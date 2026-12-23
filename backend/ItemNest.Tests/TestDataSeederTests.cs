using ItemNest.Infrastructure.Data;
using ItemNest.Infrastructure.Seed;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ItemNest.Tests;

/// <summary>Uses its own database, because the seeder only fills an empty one.</summary>
public class TestDataSeederTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Seed_FillsAFreshDatabase()
    {
        using var scope = factory.Services.CreateScope();

        await scope.ServiceProvider.GetRequiredService<TestDataSeeder>().SeedAsync();

        var context = scope.ServiceProvider.GetRequiredService<ItemNestDbContext>();
        Assert.True(await context.ItemPosts.AnyAsync());
    }
}
