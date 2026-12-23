using Google.Apis.Auth;
using ItemNest.Application.Interfaces;

namespace ItemNest.Infrastructure.Services;

public class GoogleTokenValidator : IGoogleTokenValidator
{
    public async Task<GoogleUserInfo> ValidateAsync(string idToken, string clientId)
    {
        var payload = await GoogleJsonWebSignature.ValidateAsync(
            idToken,
            new GoogleJsonWebSignature.ValidationSettings { Audience = [clientId] });

        return new GoogleUserInfo(payload.Email, payload.EmailVerified, payload.Name);
    }
}
