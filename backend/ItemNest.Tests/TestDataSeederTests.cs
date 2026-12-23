using ItemNest.Infrastructure.Data;
using ItemNest.Infrastructure.Seed;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ItemNest.Tests;

/// <summary>Uses its own database, because the seeder only fills an empty one.</summary>
public class TestDataSeederTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Seed_GivesEveryPostAPhoto()
    {
        using var scope = factory.Services.CreateScope();

        await scope.ServiceProvider.GetRequiredService<TestDataSeeder>().SeedAsync();

        var context = scope.ServiceProvider.GetRequiredService<ItemNestDbContext>();
        var posts = await context.ItemPosts.Include(x => x.Images).ToListAsync();
        Assert.NotEmpty(posts);

        foreach (var post in posts)
        {
            var image = Assert.Single(post.Images);
            var file = new FileInfo(Path.Combine(factory.WebRoot, image.ImageUrl.TrimStart('/')));
            Assert.True(file.Exists, $"'{post.Title}' has no photo at {image.ImageUrl}");
            Assert.Equal(file.Length, image.FileSize);
        }
    }
}
