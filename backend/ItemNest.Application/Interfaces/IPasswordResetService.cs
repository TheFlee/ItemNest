using ItemNest.Application.DTOs;

namespace ItemNest.Application.Interfaces;

public interface IPasswordResetService
{
    bool IsAvailable { get; }

    /// <summary>Does nothing, without an error, when no usable account has this email.</summary>
    Task SendLinkAsync(ForgotPasswordDto dto);

    Task ResetAsync(ResetPasswordDto dto);
}
