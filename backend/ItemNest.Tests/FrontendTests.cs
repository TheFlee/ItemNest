using System.Net;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

/// <summary>The built frontend, served by the API.</summary>
[Collection(nameof(ApiCollection))]
public class FrontendTests(ApiFactory factory)
{
    private const string Html = "<html lang=\"en\"><head><title>ItemNest</title></head><body></body></html>";

    private async Task<string> GetPageAsync(string url)
    {
        await File.WriteAllTextAsync(Path.Combine(factory.WebRoot, "index.html"), Html);
        return await factory.CreateClient().GetStringAsync(url);
    }

    [Theory]
    [InlineData("/en")]
    [InlineData("/index.html")]
    [InlineData("/en/posts/no-such-post")]
    public async Task Page_IsCheckedForANewVersionOnEveryVisit(string url)
    {
        await File.WriteAllTextAsync(Path.Combine(factory.WebRoot, "index.html"), Html);

        var response = await factory.CreateClient().GetAsync(url);

        Assert.True(response.IsSuccessStatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.True(response.Headers.CacheControl?.NoCache);
    }

    [Fact]
    public async Task SharedPost_ShowsItsTitlePlaceRewardAndAddress()
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync("Black wallet", "Nizami street", reward: 50);

        var page = await GetPageAsync($"/en/posts/{post.Slug}");

        Assert.Contains("<title>Black wallet | ItemNest</title>", page);
        Assert.Contains("<meta property=\"og:title\" content=\"Black wallet\">", page);
        Assert.Contains("content=\"Lost, Nizami street. Reward 50 ₼. Some description\"", page);
        Assert.Contains($"<meta property=\"og:url\" content=\"{ApiFactory.PublicUrl}/en/posts/{post.Slug}\">", page);
    }

    [Fact]
    public async Task SharedPost_InAzerbaijani_IsDescribedInAzerbaijani()
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync("Qara cüzdan", "Bulvar", PostType.Found);

        var page = await GetPageAsync($"/az/posts/{post.Slug}");

        Assert.Contains("<html lang=\"az\">", page);
        Assert.Contains("content=\"Tapılıb, Bulvar. Some description\"", page);
    }

    [Fact]
    public async Task SharedPost_WithAPhoto_LinksToItWithItsFullAddress()
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent([1, 2, 3]);
        file.Headers.ContentType = new("image/webp");
        form.Add(file, "file", "photo.webp");
        (await owner.PostAsync($"/api/itemposts/{post.Id}/images", form)).EnsureSuccessStatusCode();

        var page = await GetPageAsync($"/en/posts/{post.Slug}");

        Assert.Contains($"<meta property=\"og:image\" content=\"{ApiFactory.PublicUrl}/uploads/itemposts/", page);
    }

    [Fact]
    public async Task SharedPost_CannotAddItsOwnHtmlToThePage()
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync("\"><script>alert(1)</script>");

        var page = await GetPageAsync($"/en/posts/{post.Slug}");

        Assert.DoesNotContain("<script>", page);
        Assert.Contains("&lt;script&gt;", page);
    }

    [Fact]
    public async Task HomePage_HasAPreviewToo()
    {
        var page = await GetPageAsync("/en");

        Assert.Contains("<meta property=\"og:title\" content=\"ItemNest\">", page);
        Assert.Contains($"<meta property=\"og:image\" content=\"{ApiFactory.PublicUrl}/old-city.webp\">", page);
    }

    [Fact]
    public async Task UnknownAddress_OnlyAnswersPageVisits()
    {
        var response = await factory.CreateClient().PostAsync("/en", null);

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }
}
