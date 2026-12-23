using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

/// <summary>Favorites, categories and reports.</summary>
[Collection(nameof(ApiCollection))]
public class CatalogTests(ApiFactory factory)
{
    [Fact]
    public async Task Favorite_CanBeAddedOnceAndRemoved()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (fan, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var url = $"/api/favorites/{post.Id}";

        Assert.True((await fan.PostAsync(url, null)).IsSuccessStatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await fan.PostAsync(url, null)).StatusCode);
        Assert.True((await (await fan.GetAsync($"/api/itemposts/{post.Id}")).ReadAsync<ItemPostDto>()).IsFavorited);

        Assert.True((await fan.DeleteAsync(url)).IsSuccessStatusCode);
        Assert.False((await (await fan.GetAsync($"/api/itemposts/{post.Id}")).ReadAsync<ItemPostDto>()).IsFavorited);
    }

    [Fact]
    public async Task Category_CreateTrimsNameAndRejectsDuplicates()
    {
        var admin = await factory.SignInAsAdminAsync();
        var name = Guid.NewGuid().ToString("N");

        var created = await (await admin.PostAsJsonAsync("/api/categories", new { name = $" {name} " }))
            .ReadAsync<CategoryDto>();
        var duplicate = await admin.PostAsJsonAsync("/api/categories", new { name });

        Assert.Equal(name, created.Name);
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
    }

    [Fact]
    public async Task Category_CreateByRegularUser_IsForbidden()
    {
        var (user, _) = await factory.SignUpAsync();

        var response = await user.PostAsJsonAsync("/api/categories", new { name = "Nope" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Report_IsCreatedOnceAndNeverForOwnPost()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (reporter, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync("Reported post");
        var request = new CreateReportDto
        {
            ItemPostId = post.Id,
            Reason = ReportReason.Spam,
            Description = "Looks like spam"
        };

        var report = await (await reporter.PostAsJsonAsync("/api/reports", request)).ReadAsync<ReportDto>();
        var again = await reporter.PostAsJsonAsync("/api/reports", request);
        var own = await owner.PostAsJsonAsync("/api/reports", request);

        Assert.Equal(ReportReason.Spam, report.Reason);
        Assert.Equal("Reported post", report.ItemPostTitle);
        Assert.Equal(post.Slug, report.ItemPostSlug);
        Assert.Equal("Test User", report.ReporterFullName);
        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, own.StatusCode);
    }
}
