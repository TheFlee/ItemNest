using Bogus;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;
using ItemNest.Infrastructure.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ItemNest.Infrastructure.Seed;

public class TestDataSeeder
{
    private readonly ItemNestDbContext _context;
    private readonly UserManager<AppUser> _userManager;
    private readonly RoleManager<IdentityRole<Guid>> _roleManager;
    private readonly IImageStorage _imageStorage;

    /// <param name="Name">The item with its color, as people would write it.</param>
    /// <param name="Photo">File name in Seed/Photos, without the extension.</param>
    private sealed record DemoItem(string Name, ItemColor Color, string Photo);

    private sealed class PostScenario
    {
        public string CategoryName { get; init; } = string.Empty;
        public DemoItem[] Items { get; init; } = [];
        public string[] Locations { get; init; } = [];
        public string[] LostDetails { get; init; } = [];
        public string[] FoundDetails { get; init; } = [];
    }

    public TestDataSeeder(
        ItemNestDbContext context,
        UserManager<AppUser> userManager,
        RoleManager<IdentityRole<Guid>> roleManager,
        IImageStorage imageStorage)
    {
        _context = context;
        _userManager = userManager;
        _roleManager = roleManager;
        _imageStorage = imageStorage;
    }

    public async Task SeedAsync()
    {
        if (await _context.ItemPosts.AnyAsync())
            return;

        await EnsureUserRoleExistsAsync();

        var users = await EnsureUsersAsync();
        var categories = await _context.Categories.AsNoTracking().ToListAsync();

        if (categories.Count == 0)
            throw new InvalidOperationException("Categories were not found. Seed categories first.");

        var categoryMap = categories.ToDictionary(x => x.Name, x => x, StringComparer.OrdinalIgnoreCase);
        var scenarios = BuildScenarios();

        var faker = new Faker();
        var heavyUserPool = BuildHeavyUserPool(users);

        foreach (var scenario in scenarios)
        {
            if (!categoryMap.TryGetValue(scenario.CategoryName, out var category))
                continue;

            var postsForCategory = faker.Random.Int(18, 28);

            for (var i = 0; i < postsForCategory; i++)
            {
                var type = faker.Random.Bool(0.58f) ? PostType.Lost : PostType.Found;
                var item = faker.PickRandom(scenario.Items);
                var location = faker.PickRandom(scenario.Locations);
                var owner = faker.PickRandom(heavyUserPool);

                var createdAt = faker.Date.RecentOffset(45);
                var eventDate = createdAt.AddHours(-faker.Random.Int(2, 240));

                var status = faker.Random.Float() switch
                {
                    < 0.72f => PostStatus.Open,
                    < 0.88f => PostStatus.Returned,
                    _ => PostStatus.Closed
                };

                var title = BuildTitle(type, item.Name);

                var post = new ItemPost
                {
                    Id = Guid.NewGuid(),
                    Title = title,
                    Slug = ItemPostService.CreateSlug(title),
                    Description = BuildDescription(faker, scenario, type, item.Name, location),
                    Type = type,
                    Status = status,
                    Color = item.Color,
                    Location = location,
                    EventDate = eventDate,
                    CreatedAt = createdAt,
                    UpdatedAt = status == PostStatus.Open
                        ? null
                        : createdAt.AddHours(faker.Random.Int(6, 120)),
                    UserId = owner.Id,
                    CategoryId = category.Id
                };

                post.Images.Add(await SavePhotoAsync(post, item.Photo));
                _context.ItemPosts.Add(post);
            }
        }

        await _context.SaveChangesAsync();
    }

    /// <summary>Every post gets its own copy, because deleting a post also deletes its files.</summary>
    private async Task<ItemImage> SavePhotoAsync(ItemPost post, string photo)
    {
        await using var content = typeof(TestDataSeeder).Assembly
            .GetManifestResourceStream($"{typeof(TestDataSeeder).Namespace}.Photos.{photo}.webp")
            ?? throw new InvalidOperationException($"Demo photo '{photo}' was not found.");

        const string contentType = "image/webp";
        var length = content.Length;
        var key = $"uploads/itemposts/{Guid.NewGuid()}.webp";

        return new ItemImage
        {
            Id = Guid.NewGuid(),
            ItemPostId = post.Id,
            ImageUrl = await _imageStorage.SaveAsync(key, content, contentType),
            StoredFileName = key,
            ContentType = contentType,
            FileSize = length,
            CreatedAt = post.CreatedAt
        };
    }

    private async Task EnsureUserRoleExistsAsync()
    {
        if (!await _roleManager.RoleExistsAsync(AppRoles.User))
        {
            var result = await _roleManager.CreateAsync(new IdentityRole<Guid>(AppRoles.User));

            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to create '{AppRoles.User}' role. {errors}");
            }
        }
    }

    private async Task<List<AppUser>> EnsureUsersAsync()
    {
        var users = await _context.Users.ToListAsync();

        var curatedUsers = new[]
        {
            ("Aylin Mammadova", "aylin.mammadova@itemnest.test"),
            ("Murad Aliyev", "murad.aliyev@itemnest.test"),
            ("Nigar Hasanli", "nigar.hasanli@itemnest.test"),
            ("Orkhan Guliyev", "orkhan.guliyev@itemnest.test"),
            ("Leyla Ibrahimova", "leyla.ibrahimova@itemnest.test"),
            ("Tural Jafarov", "tural.jafarov@itemnest.test"),
            ("Sabina Rustamli", "sabina.rustamli@itemnest.test"),
            ("Kamran Safarov", "kamran.safarov@itemnest.test"),
            ("Emil Ahmadov", "emil.ahmadov@itemnest.test"),
            ("Fidan Karimova", "fidan.karimova@itemnest.test")
        };

        foreach (var (fullName, email) in curatedUsers)
        {
            if (users.Any(x => string.Equals(x.Email, email, StringComparison.OrdinalIgnoreCase)))
                continue;

            var user = new AppUser
            {
                Id = Guid.NewGuid(),
                FullName = fullName,
                Email = email,
                UserName = email,
                CreatedAt = DateTimeOffset.UtcNow.AddDays(-Random.Shared.Next(20, 180))
            };

            var createResult = await _userManager.CreateAsync(user, "Password123!");

            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to create seeded user '{email}'. {errors}");
            }

            var addRoleResult = await _userManager.AddToRoleAsync(user, AppRoles.User);

            if (!addRoleResult.Succeeded)
            {
                var errors = string.Join("; ", addRoleResult.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to add seeded user '{email}' to role. {errors}");
            }

            users.Add(user);
        }

        var targetUserCount = 28;
        var nextIndex = 1;

        while (users.Count < targetUserCount)
        {
            var email = $"test.user{nextIndex:D2}@itemnest.test";

            if (users.Any(x => string.Equals(x.Email, email, StringComparison.OrdinalIgnoreCase)))
            {
                nextIndex++;
                continue;
            }

            var faker = new Faker();
            var user = new AppUser
            {
                Id = Guid.NewGuid(),
                FullName = faker.Name.FullName(),
                Email = email,
                UserName = email,
                CreatedAt = DateTimeOffset.UtcNow.AddDays(-Random.Shared.Next(10, 180))
            };

            var createResult = await _userManager.CreateAsync(user, "Password123!");

            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to create generated user '{email}'. {errors}");
            }

            var addRoleResult = await _userManager.AddToRoleAsync(user, AppRoles.User);

            if (!addRoleResult.Succeeded)
            {
                var errors = string.Join("; ", addRoleResult.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to add generated user '{email}' to role. {errors}");
            }

            users.Add(user);
            nextIndex++;
        }

        return users;
    }

    private static List<AppUser> BuildHeavyUserPool(List<AppUser> users)
    {
        var orderedUsers = users.OrderBy(x => x.CreatedAt).ToList();

        if (orderedUsers.Count <= 6)
            return orderedUsers;

        var heavyUsers = orderedUsers.Take(8).ToList();
        var pool = new List<AppUser>();

        pool.AddRange(heavyUsers);
        pool.AddRange(heavyUsers);
        pool.AddRange(orderedUsers);

        return pool;
    }

    private static List<PostScenario> BuildScenarios()
    {
        return
        [
            new PostScenario
            {
                CategoryName = "Wallet",
                Items =
                [
                    new("qara dəri cüzdan", ItemColor.Black, "wallet-black"),
                    new("qəhvəyi kart qabı", ItemColor.Brown, "card-holder-brown"),
                    new("boz cüzdan", ItemColor.Gray, "wallet-gray"),
                    new("qırmızı sikkə cüzdanı", ItemColor.Red, "coin-purse-red")
                ],
                Locations =
                [
                    "28 May metro",
                    "Gənclik Mall",
                    "Nizami küçəsi",
                    "Bulvar"
                ],
                LostDetails =
                [
                    "İçərisində şəxsi kartlar və nağd pul var.",
                    "Cüzdanın içərisində bank kartları və şəxsiyyət vəsiqəsi var.",
                    "İçərisində bir neçə kart və az miqdarda pul var."
                ],
                FoundDetails =
                [
                    "Gəzinti zonasında tapıldı, təhlükəsiz saxlanıldı.",
                    "Sahibinə qaytarmaq üçün götürülüb, mühafizə edilir.",
                    "Yerdə görülüb, saxlanmaq üçün götürülüb."
                ]
            },
            new PostScenario
            {
                CategoryName = "Phone",
                Items =
                [
                    new("mavi iPhone 13 Pro", ItemColor.Blue, "phone-blue"),
                    new("ağ iPhone 13 Pro", ItemColor.White, "phone-white-iphone"),
                    new("ağ Samsung Galaxy A13", ItemColor.White, "phone-white"),
                    new("qara Samsung Galaxy A14", ItemColor.Black, "phone-black")
                ],
                Locations =
                [
                    "Narimanov metro",
                    "Əhmədli metro",
                    "Gənclik metro",
                    "Xətai metro"
                ],
                LostDetails =
                [
                    "Telefonun qoruyucu qabı var, vacib şəxsi məlumatlar içindədir.",
                    "Cihaz yəqin ki, taksidə və ya oturacaqda unudulub.",
                    "Kilid ekranındakı foto onu tanımağa kömək edə bilər."
                ],
                FoundDetails =
                [
                    "Telefon söndürülmüş vəziyyətdə tapıldı, mühafizə edilir.",
                    "İctimai nəqliyyat yaxınlığında tapıldı, başqasına verilməyib.",
                    "Telefon işləyir, özümdə saxlayıram."
                ]
            },
            new PostScenario
            {
                CategoryName = "Keys",
                Items =
                [
                    new("gümüşü ev açarı", ItemColor.Silver, "key-silver"),
                    new("fləşkartlı açar dəsti", ItemColor.Black, "keys-usb"),
                    new("qırmızı brelokli avtomobil açarı", ItemColor.Black, "car-key-black"),
                    new("avtomobil və ev açarları", ItemColor.Black, "key-ring-black")
                ],
                Locations =
                [
                    "Əhmədli metro",
                    "Yasamal qəsəbəsi",
                    "Elmlər metro",
                    "Bina ticarət mərkəzi"
                ],
                LostDetails =
                [
                    "Açarlar yəqin ki, gəzərkən cibimdən düşüb.",
                    "Ehtiyat açarım yoxdur, ona görə tez tapmaq vacibdir.",
                    "Son dəfə giriş qapısının yanında istifadə etmişəm."
                ],
                FoundDetails =
                [
                    "Yolda tapmışam, özümdə saxlayıram.",
                    "Giriş qapısının yanında idi, sahibini gözləyir.",
                    "Skamyanın üstündə qalmışdı."
                ]
            },
            new PostScenario
            {
                CategoryName = "Bag",
                Items =
                [
                    new("qara kürək çantası", ItemColor.Black, "backpack-black"),
                    new("qara noutbuk çantası", ItemColor.Black, "laptop-bag-black"),
                    new("qəhvəyi dəri portfel", ItemColor.Brown, "briefcase-brown"),
                    new("boz çiyin çantası", ItemColor.Gray, "messenger-gray")
                ],
                Locations =
                [
                    "Bakı Avtovağzalı",
                    "28 Mall",
                    "Koroğlu metro",
                    "Gənclik Mall"
                ],
                LostDetails =
                [
                    "İçərisində şəxsi əşyalar və gündəlik lazımlıqlar var.",
                    "Çantada sənədlər, zaryadlayıcılar və kiçik aksesuarlar ola bilər.",
                    "Yəqin ki, oturma yerinin yanında unudulub."
                ],
                FoundDetails =
                [
                    "Çanta sahibsiz tapıldı, salamat vəziyyətdə saxlanılır.",
                    "Sahibini tapmaq üçün dərhal götürüldü.",
                    "Bina içindəki açıq yerdə tapıldı, qorunub."
                ]
            },
            new PostScenario
            {
                CategoryName = "Documents",
                Items =
                [
                    new("tünd göy sənəd qovluğu", ItemColor.Blue, "folder-blue"),
                    new("qara qeyd dəftəri", ItemColor.Black, "notebook-black"),
                    new("sarı sənəd qovluğu", ItemColor.Yellow, "folder-yellow")
                ],
                Locations =
                [
                    "ASAN xidmət mərkəzi",
                    "Sahil metro",
                    "Nizami metro",
                    "Bakı Dövlət Universiteti"
                ],
                LostDetails =
                [
                    "İçində mənim üçün vacib sənədlər və qeydlər var.",
                    "Yəqin ki, görüşdən sonra stolun üstündə qalıb.",
                    "Sənədlər mənə təcili lazımdır."
                ],
                FoundDetails =
                [
                    "Quru və salamatdır, özümdə saxlayıram.",
                    "Stolun üstündə qalmışdı, sahibinə qaytarmaq istəyirəm.",
                    "İçindəkilərə toxunmamışam."
                ]
            },
            new PostScenario
            {
                CategoryName = "Watch",
                Items =
                [
                    new("qara Casio saat", ItemColor.Black, "watch-casio"),
                    new("qara idman saatı", ItemColor.Black, "watch-digital"),
                    new("mavi Garmin idman saatı", ItemColor.Blue, "watch-sport"),
                    new("qara qayışlı qızılı saat", ItemColor.Gold, "watch-gold"),
                    new("gümüşü qol saatı", ItemColor.Silver, "watch-silver")
                ],
                Locations =
                [
                    "Deniz Mall",
                    "Bulvar",
                    "Narimanov qəsəbəsi",
                    "idman mərkəzinin soyunma otağı"
                ],
                LostDetails =
                [
                    "Saatın sahibi üçün emosional dəyəri var.",
                    "Gün ərzində çıxarılıb unudula bilərdi.",
                    "Hərəkət və ya idman zamanı itirilmiş ola bilər."
                ],
                FoundDetails =
                [
                    "Saat bütöv vəziyyətdə tapıldı, mühafizə edilir.",
                    "Tez fərq edildi, etibarlı yerə götürüldü.",
                    "Yaxşı vəziyyətdə tapıldı, qorunub."
                ]
            },
            new PostScenario
            {
                CategoryName = "Jewelry",
                Items =
                [
                    new("daşlı qızıl üzük", ItemColor.Gold, "ring-gold"),
                    new("ürək formalı gümüş üzük", ItemColor.Silver, "ring-silver"),
                    new("gümüş qolbaq", ItemColor.Silver, "bracelet-silver"),
                    new("qızıl boyunbağı", ItemColor.Gold, "necklace-gold"),
                    new("qızıl sırğalar", ItemColor.Gold, "earrings-gold")
                ],
                Locations =
                [
                    "toy salonu yanındakı dayanacaq",
                    "Nizami küçəsi",
                    "ticarət mərkəzi tualet otağı",
                    "gözəllik salonu girişi"
                ],
                LostDetails =
                [
                    "Əşyanın yüksək şəxsi və emosional dəyəri var.",
                    "Fərq edilmədən düşmüş ola bilər.",
                    "Zinət əşyası kiçikdir, asan nəzərdən qaçır."
                ],
                FoundDetails =
                [
                    "Zinət əşyası tapıldı, itirməmək üçün mühafizə edildi.",
                    "Diqqətlə götürüldü, təhlükəsiz saxlanılır.",
                    "Təmiz qapalı yerdə tapıldı."
                ]
            },
            new PostScenario
            {
                CategoryName = "Other",
                Items =
                [
                    new("qara simsiz qulaqlıq", ItemColor.Black, "earbuds-black"),
                    new("ağ AirPods qulaqlıq", ItemColor.White, "earbuds-white"),
                    new("qara gün eynəyi", ItemColor.Black, "sunglasses-black"),
                    new("mavi USB fləşkart", ItemColor.Blue, "usb-blue"),
                    new("qara Energizer powerbank", ItemColor.Black, "power-bank-black")
                ],
                Locations =
                [
                    "Fontan Meydanı yanındakı kafe",
                    "metro keçidi",
                    "ofis binasının lobbisi",
                    "şəhər avtobusu dayanacağı"
                ],
                LostDetails =
                [
                    "Yəqin ki, masada və ya oturacaqda unutmuşam.",
                    "Hər gün istifadə edirəm, tapsanız çox sevinərəm.",
                    "Avtobusdan düşəndə yoxa çıxdığını gördüm."
                ],
                FoundDetails =
                [
                    "Oturacaqda qalmışdı, özümdə saxlayıram.",
                    "Yaxşı vəziyyətdədir, sahibinə qaytarmaq istəyirəm.",
                    "Masanın üstündə unudulmuşdu."
                ]
            }
        ];
    }

    private static string BuildTitle(PostType type, string itemName)
    {
        var subject = char.ToUpper(itemName[0]) + itemName[1..];

        return type == PostType.Lost ? $"{subject} itirilib" : $"{subject} tapılıb";
    }

    private static string BuildDescription(
        Faker faker,
        PostScenario scenario,
        PostType type,
        string itemName,
        string location)
    {
        var place = char.ToUpper(location[0]) + location[1..];

        return type == PostType.Lost
            ? $"{place} ətrafında {itemName} itirmişəm. {faker.PickRandom(scenario.LostDetails)} Məlumatınız varsa, mənə yazın."
            : $"{place} ətrafında {itemName} tapmışam. {faker.PickRandom(scenario.FoundDetails)} Sizindirsə, mənə yazın.";
    }
}
