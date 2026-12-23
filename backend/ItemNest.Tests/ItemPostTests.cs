using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class ItemPostTests(ApiFactory factory)
{
    private static object UpdateRequest(ItemPostDto post, int status, string? title = null, int? reward = null) => new
    {
        title = title ?? post.Title,
        description = post.Description,
        color = (int)post.Color,
        location = post.Location,
        eventDate = post.EventDate,
        categoryId = post.CategoryId,
        status,
        reward
    };

    private async Task<int> CountAsync(string query) =>
        (await (await factory.CreateClient().GetAsync($"/api/itemposts?{query}"))
            .ReadAsync<PagedResponseDto<ItemPostDto>>()).TotalCount;

    [Fact]
    public async Task Create_ReturnsOpenPostOwnedByCaller()
    {
        var (client, auth) = await factory.SignUpAsync();

        var post = await client.CreatePostAsync("Lost iPhone");

        Assert.Equal("Lost iPhone", post.Title);
        Assert.Equal(PostStatus.Open, post.Status);
        Assert.Equal(auth.UserId, post.UserId);
        Assert.Equal("Test User", post.UserFullName);
        Assert.Equal("Wallet", post.CategoryName);
        Assert.True(post.IsOwner);
    }

    [Fact]
    public async Task Create_AcceptsEventDateWithLocalOffset()
    {
        var (client, _) = await factory.SignUpAsync();
        var eventDate = new DateTimeOffset(2026, 3, 10, 16, 0, 0, TimeSpan.FromHours(4));

        var post = await client.CreatePostAsync(eventDate: eventDate);

        Assert.Equal(eventDate, post.EventDate);
    }

    [Fact]
    public async Task GetMatches_FindsOppositePostNearby()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var place = Guid.NewGuid().ToString("N");
        var lost = await loser.CreatePostAsync(location: place);
        var found = await finder.CreatePostAsync(location: place, type: PostType.Found);

        var matches = await (await loser.GetAsync($"/api/itemposts/{lost.Id}/matches"))
            .ReadAsync<List<MatchedItemPostDto>>();

        Assert.Equal(found.Id, matches[0].Id);
        Assert.Equal(100, matches[0].MatchScore);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task GetMatches_AreShownToEveryone(bool signedIn)
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var place = Guid.NewGuid().ToString("N");
        var lost = await loser.CreatePostAsync(location: place, reward: 50);
        var found = await finder.CreatePostAsync(location: place, type: PostType.Found);
        var visitor = signedIn ? (await factory.SignUpAsync()).Client : factory.CreateClient();

        var matches = await (await visitor.GetAsync($"/api/itemposts/{found.Id}/matches"))
            .ReadAsync<List<MatchedItemPostDto>>();

        Assert.Equal(lost.Id, matches[0].Id);
        Assert.Equal(50, matches[0].Reward);
    }

    [Fact]
    public async Task GetMatches_LeavesOutUnlikelyPosts()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var lost = await loser.CreatePostAsync("Samsung phone", Guid.NewGuid().ToString("N"));
        var found = await finder.CreatePostAsync("Red iPhone", Guid.NewGuid().ToString("N"), PostType.Found);
        found.Color = ItemColor.Red;
        await (await finder.PutAsJsonAsync($"/api/itemposts/{found.Id}", UpdateRequest(found, 0))).ReadAsync<ItemPostDto>();

        var matches = await (await loser.GetAsync($"/api/itemposts/{lost.Id}/matches"))
            .ReadAsync<List<MatchedItemPostDto>>();

        Assert.DoesNotContain(matches, match => match.Id == found.Id);
    }

    [Theory]
    [InlineData(PostType.Lost, 50)]
    [InlineData(PostType.Found, null)]
    public async Task Reward_IsKeptOnlyOnLostPosts(PostType type, int? expected)
    {
        var (client, _) = await factory.SignUpAsync();

        var created = await client.CreatePostAsync(type: type, reward: 50);
        var updated = await (await client.PutAsJsonAsync(
            $"/api/itemposts/{created.Id}", UpdateRequest(created, 0, reward: 50))).ReadAsync<ItemPostDto>();

        Assert.Equal(expected, created.Reward);
        Assert.Equal(expected, updated.Reward);
    }

    [Fact]
    public async Task GetAll_CanShowOnlyPostsWithAReward()
    {
        var (client, _) = await factory.SignUpAsync();
        var place = Guid.NewGuid().ToString("N");
        await client.CreatePostAsync(location: place, reward: 50);
        await client.CreatePostAsync(location: place);

        Assert.Equal(1, await CountAsync($"location={place}&hasReward=true"));
        Assert.Equal(2, await CountAsync($"location={place}"));
    }

    [Fact]
    public async Task Reward_CanBeChangedAndRemoved()
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync(reward: 50);

        var changed = await (await client.PutAsJsonAsync(
            $"/api/itemposts/{post.Id}", UpdateRequest(post, 0, reward: 80))).ReadAsync<ItemPostDto>();
        var removed = await (await client.PutAsJsonAsync(
            $"/api/itemposts/{post.Id}", UpdateRequest(post, 0))).ReadAsync<ItemPostDto>();

        Assert.Equal(80, changed.Reward);
        Assert.Null(removed.Reward);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    [InlineData(100_001)]
    public async Task Reward_OutsideTheAllowedRange_IsRejected(int reward)
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        var create = await client.PostAsJsonAsync("/api/itemposts", new CreateItemPostDto
        {
            Title = post.Title,
            Description = post.Description,
            Type = PostType.Lost,
            Color = post.Color,
            Location = post.Location,
            EventDate = post.EventDate,
            CategoryId = post.CategoryId,
            Reward = reward
        });
        var update = await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", UpdateRequest(post, 0, reward: reward));

        Assert.Equal(HttpStatusCode.BadRequest, create.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, update.StatusCode);
    }

    [Fact]
    public async Task GetMyPosts_ReturnsOnlyCallersPosts()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (other, _) = await factory.SignUpAsync();
        var mine = await owner.CreatePostAsync();
        await other.CreatePostAsync();

        var posts = await (await owner.GetAsync("/api/itemposts/my")).ReadAsync<List<ItemPostDto>>();

        Assert.Equal(mine.Id, Assert.Single(posts).Id);
    }

    [Theory]
    [InlineData(PostStatus.Returned)]
    [InlineData(PostStatus.Closed)]
    public async Task Update_ByOwner_SavesStatus(PostStatus status)
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        await (await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", UpdateRequest(post, (int)status)))
            .ReadAsync<ItemPostDto>();

        var saved = await (await client.GetAsync($"/api/itemposts/{post.Id}")).ReadAsync<ItemPostDto>();
        Assert.Equal(status, saved.Status);
    }

    [Fact]
    public async Task Update_WithUnknownStatus_IsRejected()
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        var response = await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", UpdateRequest(post, 99));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_WithoutStatus_IsRejected()
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        var response = await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", new
        {
            title = post.Title,
            description = post.Description,
            color = (int)post.Color,
            location = post.Location,
            eventDate = post.EventDate,
            categoryId = post.CategoryId
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_ByAnotherUser_IsForbidden()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (other, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();

        var response = await other.PutAsJsonAsync($"/api/itemposts/{post.Id}", UpdateRequest(post, 0, "Hijacked"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("searchTerm", "WALLET")]
    [InlineData("searchTerm", "wallet")]
    [InlineData("searchTerm", "əlcək")]
    [InlineData("location", "nizami")]
    public async Task GetAll_FiltersIgnoreCase(string parameter, string value)
    {
        var (client, _) = await factory.SignUpAsync();
        var marker = Guid.NewGuid().ToString("N");
        await client.CreatePostAsync($"{marker} Wallet ƏLCƏK", $"{marker} Nizami");

        Assert.Equal(1, await CountAsync($"{parameter}={Uri.EscapeDataString($"{marker} {(value == "əlcək" ? "wallet əlcək" : value)}")}"));
    }

    [Theory]
    [InlineData("mavi çantası")]
    [InlineData("çantası,  mavi")]
    [InlineData("mavi cantasi")]
    [InlineData("QIRMIZI")]
    [InlineData("qirmizi")]
    [InlineData("İTİRİLDİ")]
    [InlineData("çantası əhmədli")]
    [InlineData("wallet")]
    public async Task GetAll_FindsEveryWordInAnyOrderAndSpelling(string words)
    {
        var (client, _) = await factory.SignUpAsync();
        var marker = Guid.NewGuid().ToString("N");
        await client.CreatePostAsync($"{marker} Mavi yol çantası, qırmızı cib itirildi", "Əhmədli metro");
        await client.CreatePostAsync($"{marker} Yaşıl çətir", "Bulvar");

        Assert.Equal(words == "wallet" ? 2 : 1, await CountAsync($"searchTerm={Uri.EscapeDataString($"{words} {marker}")}"));
    }

    [Theory]
    [InlineData("ehmedli")]
    [InlineData("ƏHMƏDLİ METRO")]
    public async Task GetAll_FindsLocationInAnySpelling(string words)
    {
        var (client, _) = await factory.SignUpAsync();
        var marker = Guid.NewGuid().ToString("N");
        await client.CreatePostAsync(location: $"Əhmədli metro {marker}");

        Assert.Equal(1, await CountAsync($"location={Uri.EscapeDataString($"{words} {marker}")}"));
    }

    [Fact]
    public async Task GetAll_TreatsWildcardsAsPlainText()
    {
        var (client, _) = await factory.SignUpAsync();
        var marker = Guid.NewGuid().ToString("N");
        await client.CreatePostAsync($"{marker} 100% wool");
        await client.CreatePostAsync($"{marker} 100 wool");

        Assert.Equal(1, await CountAsync($"searchTerm={Uri.EscapeDataString($"{marker} 100%")}"));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Delete_RemovesStoredImages(bool asAdmin)
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var file = new ByteArrayContent([1, 2, 3]);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        var image = await (await owner.PostAsync(
                $"/api/itemposts/{post.Id}/images",
                new MultipartFormDataContent { { file, "File", "photo.png" } }))
            .ReadAsync<ItemImageDto>();
        var path = Path.Combine(factory.WebRoot, image.ImageUrl.TrimStart('/'));
        Assert.True(File.Exists(path));

        var response = asAdmin
            ? await (await factory.SignInAsAdminAsync()).DeleteAsync($"/api/admin/posts/{post.Id}")
            : await owner.DeleteAsync($"/api/itemposts/{post.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.False(File.Exists(path));
    }
}
