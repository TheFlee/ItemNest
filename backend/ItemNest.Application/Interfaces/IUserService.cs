using ItemNest.Application.DTOs;

namespace ItemNest.Application.Interfaces;

public interface IUserService
{
    Task<CurrentUserDto> GetCurrentUserAsync(Guid userId);
    Task<AuthResponseDto> UpdateEmailAsync(Guid userId, UpdateUserEmailDto dto);
    Task<AuthResponseDto> ChangePasswordAsync(Guid userId, ChangePasswordDto dto);

    /// <summary>Deletes the account with its posts, photos, chats, claims and reports.</summary>
    Task DeleteAccountAsync(Guid userId, DeleteAccountDto dto);

    Task<IReadOnlyList<BlockedUserDto>> GetBlockedAsync(Guid userId);
    Task BlockAsync(Guid userId, Guid blockedId);
    Task UnblockAsync(Guid userId, Guid blockedId);

    Task<IReadOnlyList<AdminUserDto>> GetAllForAdminAsync();
    Task<AdminUserDto> AdminUpdateRoleAsync(Guid currentAdminUserId, Guid targetUserId, string role);
    Task<AdminUserDto> AdminUpdateBlockStatusAsync(Guid currentAdminUserId, Guid targetUserId, bool isBlocked);
}