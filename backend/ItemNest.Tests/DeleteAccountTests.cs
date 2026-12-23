using System.Net;
using System.Net.Http.Json;
using ImageMagick;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class DeleteAccountTests(ApiFactory factory)
{
    private static Task<HttpResponseMessage> DeleteAccountAsync(HttpClient client, object confirmation) =>
        client.SendAsync(new HttpRequestMessage(HttpMethod.Delete, "/api/users/me")
        {
            Content = JsonContent.Create(confirmation)
        });

    [Fact]
    public async Task Delete_RemovesEverythingThePersonLeftBehind()
    {
        var (leaver, auth) = await factory.SignUpAsync();
        var (other, _) = await factory.SignUpAsync();
        var ownPost = await leaver.CreatePostAsync("Found bag", type: PostType.Found);
        var image = await (await leaver.PostAsync($"/api/itemposts/{ownPost.Id}/images",
                TestPhotos.Form(TestPhotos.Create(MagickFormat.Png), "image/png", "photo.png")))
            .ReadAsync<ItemImageDto>();
        var otherPost = await other.CreatePostAsync("Found keys", type: PostType.Found);
        // Every kind of link between the two people, in both directions.
        foreach (var (person, post) in new[] { (leaver, otherPost), (other, ownPost) })
        {
            (await person.PostAsJsonAsync($"/api/itemposts/{post.Id}/claims", new { details = "There is a red tag inside" }))
                .EnsureSuccessStatusCode();
            (await person.PostAsync($"/api/favorites/{post.Id}", null)).EnsureSuccessStatusCode();
            (await person.PostAsJsonAsync("/api/reports", new { itemPostId = post.Id, reason = 1, description = "Looks wrong" }))
                .EnsureSuccessStatusCode();
        }

        var response = await DeleteAccountAsync(leaver, new { currentPassword = ApiClientExtensions.Password });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await leaver.GetAsync("/api/users/me")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/itemposts/{ownPost.Id}")).StatusCode);
        Assert.False(File.Exists(Path.Combine(factory.WebRoot, image.ImageUrl.TrimStart('/'))));
        Assert.Empty((await other.GetFromJsonAsync<List<ChatDto>>("/api/chats"))!);
        Assert.Empty((await other.GetFromJsonAsync<List<ClaimDto>>($"/api/itemposts/{otherPost.Id}/claims"))!);
        Assert.False((await factory.CreateClient().LoginAsync(auth.Email, ApiClientExtensions.Password)).IsSuccessStatusCode);
        // The address is free again.
        await factory.SignUpAsync(auth.Email);
    }

    [Fact]
    public async Task Delete_WithAWrongPassword_ChangesNothing()
    {
        var (client, auth) = await factory.SignUpAsync();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await DeleteAccountAsync(client, new { currentPassword = "wrong-password" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await DeleteAccountAsync(client, new { email = auth.Email })).StatusCode);

        Assert.True((await client.GetAsync("/api/users/me")).IsSuccessStatusCode);
    }

    [Fact]
    public async Task Delete_WithoutAPassword_AsksForTheEmailInstead()
    {
        var email = ApiClientExtensions.NewEmail();
        var client = factory.CreateClient();
        var auth = await (await client.PostAsJsonAsync("/api/auth/google", new { idToken = email }))
            .ReadAsync<AuthResponseDto>();
        client.WithToken(auth.Token);
        Assert.False((await client.GetFromJsonAsync<CurrentUserDto>("/api/users/me"))!.HasPassword);

        Assert.Equal(HttpStatusCode.BadRequest,
            (await DeleteAccountAsync(client, new { email = "someone@else.test" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,
            (await DeleteAccountAsync(client, new { email = email.ToUpperInvariant() })).StatusCode);
    }

    [Fact]
    public async Task Delete_IsNotForAdministrators()
    {
        var admin = await factory.SignInAsAdminAsync();

        var response = await DeleteAccountAsync(admin, new { currentPassword = ApiFactory.AdminPassword });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.True((await admin.GetAsync("/api/users/me")).IsSuccessStatusCode);
    }
}
