using System.Text;
using ItemNest.Application.Configurations;
using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace ItemNest.Infrastructure.Services;

public class PasswordResetService(
    UserManager<AppUser> userManager,
    IEmailSender emailSender,
    IMemoryCache cache,
    IOptions<AppSettings> appSettings) : IPasswordResetService
{
    private const string InvalidLink = "This link is no longer valid. Please ask for a new one.";
    private static readonly TimeSpan TimeBetweenEmails = TimeSpan.FromMinutes(1);

    public bool IsAvailable => emailSender.IsConfigured;

    public async Task SendLinkAsync(ForgotPasswordDto dto)
    {
        if (!IsAvailable)
            throw new InvalidOperationException("Password reset is not available right now.");

        var user = await userManager.FindByEmailAsync(dto.Email.Trim());
        if (user is null || user.IsBlocked)
            return;

        // Stops anyone from filling a stranger's inbox.
        var cacheKey = $"password-reset:{user.Id}";
        if (cache.TryGetValue(cacheKey, out _))
            return;
        cache.Set(cacheKey, true, TimeBetweenEmails);

        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        var language = dto.Language == "az" ? "az" : "en";

        // After the #, so the token never reaches a server log.
        var link = $"{appSettings.Value.PublicUrl}/{language}/reset-password" +
                   $"#email={Uri.EscapeDataString(user.Email!)}" +
                   $"&token={WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token))}";

        var (subject, body) = language == "az"
            ? ("ItemNest şifrənizi yeniləyin",
               $"Salam, {user.FullName}.\n\nYeni şifrə təyin etmək üçün bu linki açın:\n{link}\n\n" +
               "Link 1 saat işləyir. Bunu siz istəməmisinizsə, məktubu nəzərə almayın, şifrəniz dəyişməyəcək.")
            : ("Reset your ItemNest password",
               $"Hello {user.FullName},\n\nOpen this link to set a new password:\n{link}\n\n" +
               "The link works for 1 hour. If you did not ask for this, ignore this email and your password stays the same.");

        try
        {
            await emailSender.SendAsync(user.Email!, subject, body);
        }
        catch
        {
            cache.Remove(cacheKey);
            throw;
        }
    }

    public async Task ResetAsync(ResetPasswordDto dto)
    {
        var user = await userManager.FindByEmailAsync(dto.Email.Trim());
        if (user is null || user.IsBlocked || Decode(dto.Token) is not { } token)
            throw new InvalidOperationException(InvalidLink);

        // Also changes the security stamp, which signs the account out everywhere.
        var result = await userManager.ResetPasswordAsync(user, token, dto.NewPassword);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(result.Errors.Any(x => x.Code == nameof(IdentityErrorDescriber.InvalidToken))
                ? InvalidLink
                : string.Join("; ", result.Errors.Select(x => x.Description)));
        }

        // Opening the link proved who owns the email, so a later Google login keeps this password.
        user.EmailConfirmed = true;
        user.AccessFailedCount = 0;
        user.LockoutEnd = null;
        await userManager.UpdateAsync(user);
    }

    private static string? Decode(string token)
    {
        try
        {
            return Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(token));
        }
        catch (FormatException)
        {
            return null;
        }
    }
}
