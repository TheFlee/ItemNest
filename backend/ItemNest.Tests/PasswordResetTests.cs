using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using System.Web;
using ItemNest.Application.DTOs;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class PasswordResetTests(ApiFactory factory)
{
    private const string NewPassword = "brand-new-password";

    private Task<HttpResponseMessage> ForgotAsync(string email, string language = "en") =>
        factory.CreateClient().PostAsJsonAsync("/api/auth/forgot-password", new { email, language });

    private Task<HttpResponseMessage> ResetAsync(string email, string token, string newPassword = NewPassword) =>
        factory.CreateClient().PostAsJsonAsync("/api/auth/reset-password", new { email, token, newPassword });

    private async Task<string> RequestTokenAsync(string email)
    {
        (await ForgotAsync(email)).EnsureSuccessStatusCode();
        var body = Assert.Single(factory.Emails.SentTo(email)).Body;
        var link = Regex.Match(body, $@"{Regex.Escape(ApiFactory.PublicUrl)}/en/reset-password#(\S+)");
        var values = HttpUtility.ParseQueryString(link.Groups[1].Value);
        Assert.Equal(email, values["email"]);
        return values["token"]!;
    }

    [Fact]
    public async Task EmailedLink_SetsANewPasswordAndEndsOldSessions()
    {
        var email = ApiClientExtensions.NewEmail();
        var (oldSession, _) = await factory.SignUpAsync(email);

        (await ResetAsync(email, await RequestTokenAsync(email))).EnsureSuccessStatusCode();

        Assert.True((await factory.CreateClient().LoginAsync(email, NewPassword)).IsSuccessStatusCode);
        Assert.False((await factory.CreateClient().LoginAsync(email, ApiClientExtensions.Password)).IsSuccessStatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await oldSession.GetAsync("/api/users/me")).StatusCode);
    }

    [Fact]
    public async Task EmailedLink_WorksOnlyOnce()
    {
        var email = ApiClientExtensions.NewEmail();
        await factory.SignUpAsync(email);
        var token = await RequestTokenAsync(email);
        (await ResetAsync(email, token)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync(email, token, "another-password")).StatusCode);
    }

    [Fact]
    public async Task EmailedLink_DoesNotOpenAnotherAccount()
    {
        var (email, otherEmail) = (ApiClientExtensions.NewEmail(), ApiClientExtensions.NewEmail());
        await factory.SignUpAsync(email);
        await factory.SignUpAsync(otherEmail);

        var response = await ResetAsync(otherEmail, await RequestTokenAsync(email));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.True((await factory.CreateClient().LoginAsync(otherEmail, ApiClientExtensions.Password)).IsSuccessStatusCode);
    }

    [Theory]
    [InlineData("not-a-token")]
    [InlineData("%%%")]
    public async Task MadeUpToken_IsRejected(string token)
    {
        var email = ApiClientExtensions.NewEmail();
        await factory.SignUpAsync(email);

        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync(email, token)).StatusCode);
    }

    [Fact]
    public async Task UnknownEmail_GetsTheSameAnswerAndNoEmail()
    {
        var email = ApiClientExtensions.NewEmail();

        Assert.Equal(HttpStatusCode.NoContent, (await ForgotAsync(email)).StatusCode);

        Assert.Empty(factory.Emails.SentTo(email));
    }

    [Fact]
    public async Task AskingAgainRightAway_DoesNotFillTheInbox()
    {
        var email = ApiClientExtensions.NewEmail();
        await factory.SignUpAsync(email);

        await ForgotAsync(email);
        await ForgotAsync(email.ToUpperInvariant());

        Assert.Single(factory.Emails.SentTo(email));
    }

    [Fact]
    public async Task Email_IsWrittenInTheLanguageOfThePage()
    {
        var email = ApiClientExtensions.NewEmail();
        await factory.SignUpAsync(email);

        await ForgotAsync(email, "az");

        var sent = Assert.Single(factory.Emails.SentTo(email));
        Assert.Equal("ItemNest şifrənizi yeniləyin", sent.Subject);
        Assert.Contains($"{ApiFactory.PublicUrl}/az/reset-password#", sent.Body);
    }

    [Fact]
    public async Task GoogleAccount_CanSetItsFirstPassword()
    {
        var email = ApiClientExtensions.NewEmail();
        await (await factory.CreateClient().PostAsJsonAsync("/api/auth/google", new { idToken = email }))
            .ReadAsync<AuthResponseDto>();

        (await ResetAsync(email, await RequestTokenAsync(email))).EnsureSuccessStatusCode();

        Assert.True((await factory.CreateClient().LoginAsync(email, NewPassword)).IsSuccessStatusCode);
    }

    [Fact]
    public async Task Page_CanAskWhetherResetIsAvailable()
    {
        var response = await factory.CreateClient().GetFromJsonAsync<PasswordResetStatusDto>("/api/auth/password-reset");

        Assert.True(response!.IsAvailable);
    }
}
