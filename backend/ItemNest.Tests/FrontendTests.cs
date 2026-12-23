namespace ItemNest.Tests;

/// <summary>The built frontend, served by the API.</summary>
[Collection(nameof(ApiCollection))]
public class FrontendTests(ApiFactory factory)
{
    [Theory]
    [InlineData("/en")]
    [InlineData("/index.html")]
    public async Task Page_IsCheckedForANewVersionOnEveryVisit(string url)
    {
        await File.WriteAllTextAsync(Path.Combine(factory.WebRoot, "index.html"), "<title>ItemNest</title>");

        var response = await factory.CreateClient().GetAsync(url);

        Assert.True(response.IsSuccessStatusCode);
        Assert.True(response.Headers.CacheControl?.NoCache);
    }
}
