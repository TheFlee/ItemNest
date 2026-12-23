namespace ItemNest.Application.Interfaces;

public record GoogleUserInfo(string? Email, bool EmailVerified, string? Name);

public interface IGoogleTokenValidator
{
    /// <summary>Validates the ID token's signature, audience and lifetime. Throws when it is not valid.</summary>
    Task<GoogleUserInfo> ValidateAsync(string idToken, string clientId);
}
