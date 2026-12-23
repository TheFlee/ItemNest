using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using Microsoft.AspNetCore.Hosting;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class AuthTests(ApiFactory factory)
{
    private Task<HttpResponseMessage> GoogleLoginAsync(string email) =>
        factory.CreateClient().PostAsJsonAsync("/api/auth/google", new { idToken = email });

    [Fact]
    public async Task GoogleLogin_EvictsWhoeverPreRegisteredTheUnverifiedEmail()
    {
        var email = ApiClientExtensions.NewEmail();
        var (squatter, squatterAuth) = await factory.SignUpAsync(email);

        var owner = await (await GoogleLoginAsync(email)).ReadAsync<AuthResponseDto>();

        Assert.Equal(squatterAuth.UserId, owner.UserId);
        Assert.False((await factory.CreateClient().LoginAsync(email, ApiClientExtensions.Password)).IsSuccessStatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await squatter.GetAsync("/api/users/me")).StatusCode);
        Assert.True((await factory.CreateClient().WithToken(owner.Token).GetAsync("/api/users/me")).IsSuccessStatusCode);
    }

    [Fact]
    public async Task GoogleLogin_EvictsWhoeverChangedTheirAccountToTheEmail()
    {
        var email = ApiClientExtensions.NewEmail();
        var (squatter, _) = await factory.SignUpAsync();
        var changed = await (await squatter.PutAsJsonAsync("/api/users/me/email",
            new { newEmail = email, currentPassword = ApiClientExtensions.Password })).ReadAsync<AuthResponseDto>();

        await (await GoogleLoginAsync(email)).ReadAsync<AuthResponseDto>();

        Assert.False((await factory.CreateClient().LoginAsync(email, ApiClientExtensions.Password)).IsSuccessStatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await factory.CreateClient().WithToken(changed.Token).GetAsync("/api/users/me")).StatusCode);
    }

    [Fact]
    public async Task GoogleLogin_Twice_KeepsFirstSessionValid()
    {
        var email = ApiClientExtensions.NewEmail();
        var first = await (await GoogleLoginAsync(email)).ReadAsync<AuthResponseDto>();

        await (await GoogleLoginAsync(email)).ReadAsync<AuthResponseDto>();

        Assert.True((await factory.CreateClient().WithToken(first.Token).GetAsync("/api/users/me")).IsSuccessStatusCode);
    }

    [Fact]
    public async Task ChangePassword_ReturnsNewSessionAndRevokesOldOnes()
    {
        var (client, _) = await factory.SignUpAsync();

        var renewed = await (await client.PutAsJsonAsync("/api/users/me/password",
            new { currentPassword = ApiClientExtensions.Password, newPassword = "another-password" }))
            .ReadAsync<AuthResponseDto>();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/users/me")).StatusCode);
        Assert.True((await factory.CreateClient().WithToken(renewed.Token).GetAsync("/api/users/me")).IsSuccessStatusCode);
    }

    [Fact]
    public async Task Login_LocksAccountAfterRepeatedFailures()
    {
        var (_, auth) = await factory.SignUpAsync();
        var client = factory.CreateClient();

        for (var i = 0; i < 10; i++)
            Assert.False((await client.LoginAsync(auth.Email, "wrong")).IsSuccessStatusCode);

        Assert.False((await client.LoginAsync(auth.Email, ApiClientExtensions.Password)).IsSuccessStatusCode);
    }

    [Fact]
    public async Task Login_SuccessResetsFailureCount()
    {
        var (_, auth) = await factory.SignUpAsync();
        var client = factory.CreateClient();

        for (var round = 0; round < 2; round++)
        {
            for (var i = 0; i < 9; i++)
                await client.LoginAsync(auth.Email, "wrong");

            Assert.True((await client.LoginAsync(auth.Email, ApiClientExtensions.Password)).IsSuccessStatusCode);
        }
    }

    [Fact]
    public async Task AuthEndpoints_AreRateLimitedPerClientAddress()
    {
        await using var limited = factory.WithWebHostBuilder(b => b.UseSetting("RateLimiting:AuthRequestsPerMinute", "3"));
        var client = limited.CreateClient();

        async Task<HttpStatusCode> Attempt(string ip)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
            {
                Content = JsonContent.Create(new { email = "nobody@itemnest.test", password = "wrong" })
            };
            request.Headers.Add("CF-Connecting-IP", ip);
            return (await client.SendAsync(request)).StatusCode;
        }

        for (var i = 0; i < 3; i++)
            Assert.Equal(HttpStatusCode.BadRequest, await Attempt("203.0.113.1"));

        Assert.Equal(HttpStatusCode.TooManyRequests, await Attempt("203.0.113.1"));
        Assert.Equal(HttpStatusCode.BadRequest, await Attempt("203.0.113.2"));
        Assert.True((await client.GetAsync("/api/categories")).IsSuccessStatusCode);
    }
}
