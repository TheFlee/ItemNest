using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Entities;
using ItemNest.Infrastructure.Data;
using ItemNest.Infrastructure.Seed;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ItemNest.Infrastructure.Services;

public class UserService : IUserService
{
    private readonly ItemNestDbContext _context;
    private readonly UserManager<AppUser> _userManager;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IImageStorage _imageStorage;
    private readonly ILogger<UserService> _logger;

    public UserService(
        ItemNestDbContext context,
        UserManager<AppUser> userManager,
        IJwtTokenService jwtTokenService,
        IImageStorage imageStorage,
        ILogger<UserService> logger)
    {
        _context = context;
        _userManager = userManager;
        _jwtTokenService = jwtTokenService;
        _imageStorage = imageStorage;
        _logger = logger;
    }

    public async Task<CurrentUserDto> GetCurrentUserAsync(Guid userId)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == userId);

        if (user is null)
            throw new KeyNotFoundException("User not found.");

        var roles = await _userManager.GetRolesAsync(user);

        return new CurrentUserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? string.Empty,
            Roles = roles.ToList(),
            IsBlocked = user.IsBlocked,
            CreatedAt = user.CreatedAt,
            ReturnedCount = await _context.CountReturnedAsync(userId),
            HasPassword = user.PasswordHash is not null
        };
    }

    public async Task<AuthResponseDto> UpdateEmailAsync(Guid userId, UpdateUserEmailDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.NewEmail))
            throw new ArgumentException("New email is required.");

        if (string.IsNullOrWhiteSpace(dto.CurrentPassword))
            throw new ArgumentException("Current password is required.");

        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            throw new KeyNotFoundException("User not found.");

        if (user.IsBlocked)
            throw new UnauthorizedAccessException("This account is blocked.");

        var newEmail = dto.NewEmail.Trim();

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, dto.CurrentPassword);
        if (!isPasswordValid)
            throw new InvalidOperationException("Current password is incorrect.");

        if (string.Equals(user.Email, newEmail, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("The new email must be different from the current email.");

        var existingUser = await _userManager.FindByEmailAsync(newEmail);
        if (existingUser is not null && existingUser.Id != user.Id)
            throw new InvalidOperationException("This email is already in use.");

        var emailToken = await _userManager.GenerateChangeEmailTokenAsync(user, newEmail);
        var emailResult = await _userManager.ChangeEmailAsync(user, newEmail, emailToken);

        if (!emailResult.Succeeded)
        {
            var errors = string.Join("; ", emailResult.Errors.Select(x => x.Description));
            throw new InvalidOperationException($"Failed to update email. {errors}");
        }

        var userNameResult = await _userManager.SetUserNameAsync(user, newEmail);
        if (!userNameResult.Succeeded)
        {
            var errors = string.Join("; ", userNameResult.Errors.Select(x => x.Description));
            throw new InvalidOperationException($"Failed to update username. {errors}");
        }

        // ChangeEmailAsync marks the address as confirmed, but nobody has proved they own it.
        user.EmailConfirmed = false;
        var confirmationResult = await _userManager.UpdateAsync(user);
        if (!confirmationResult.Succeeded)
        {
            var errors = string.Join("; ", confirmationResult.Errors.Select(x => x.Description));
            throw new InvalidOperationException($"Failed to update email. {errors}");
        }

        return await CreateAuthResponseAsync(user);
    }

    private async Task<AuthResponseDto> CreateAuthResponseAsync(AppUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);

        return new AuthResponseDto
        {
            Token = _jwtTokenService.GenerateToken(user, roles),
            UserId = user.Id,
            Email = user.Email ?? string.Empty,
            FullName = user.FullName,
            Roles = roles.ToList(),
            ExpiresAt = _jwtTokenService.GetTokenExpiration()
        };
    }

    public async Task<AuthResponseDto> ChangePasswordAsync(Guid userId, ChangePasswordDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.CurrentPassword))
            throw new ArgumentException("Current password is required.");

        if (string.IsNullOrWhiteSpace(dto.NewPassword))
            throw new ArgumentException("New password is required.");

        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            throw new KeyNotFoundException("User not found.");

        if (user.IsBlocked)
            throw new UnauthorizedAccessException("This account is blocked.");

        var isSamePassword = await _userManager.CheckPasswordAsync(user, dto.NewPassword);
        if (isSamePassword)
            throw new InvalidOperationException("The new password must be different from the current password.");

        var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);

        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(x => x.Description));
            throw new InvalidOperationException(errors);
        }

        return await CreateAuthResponseAsync(user);
    }

    public async Task DeleteAccountAsync(Guid userId, DeleteAccountDto dto)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString())
            ?? throw new KeyNotFoundException("User not found.");

        if (user.PasswordHash is not null)
        {
            if (!await _userManager.CheckPasswordAsync(user, dto.CurrentPassword ?? string.Empty))
                throw new InvalidOperationException("Current password is incorrect.");
        }
        else if (!string.Equals(user.Email, dto.Email?.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("The email address does not match your account.");
        }

        // The site must keep an administrator, and the first one would come back at the next start.
        if (await _userManager.IsInRoleAsync(user, AppRoles.Admin))
            throw new InvalidOperationException(
                "Administrators cannot delete their account. Ask another administrator to remove your admin role first.");

        var imageKeys = await _context.ItemImages
            .Where(x => x.ItemPost.UserId == userId)
            .Select(x => x.StoredFileName)
            .ToListAsync();

        // The database refuses to delete a user while any of these are left. Their posts go with the user.
        await using (var transaction = await _context.Database.BeginTransactionAsync())
        {
            await _context.Reports
                .Where(x => x.ReporterUserId == userId || x.ItemPost.UserId == userId)
                .ExecuteDeleteAsync();
            await _context.Reports
                .Where(x => x.ReviewedByUserId == userId)
                .ExecuteUpdateAsync(x => x.SetProperty(report => report.ReviewedByUserId, (Guid?)null));
            await _context.ItemClaims
                .Where(x => x.ClaimantId == userId)
                .ExecuteDeleteAsync();
            await _context.Chats
                .Where(x => x.InitiatorUserId == userId || x.RecipientUserId == userId)
                .ExecuteDeleteAsync();
            await _context.Favorites
                .Where(x => x.UserId == userId)
                .ExecuteDeleteAsync();

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to delete the account. {errors}");
            }

            await transaction.CommitAsync();
        }

        await _imageStorage.DeleteAllAsync(imageKeys, _logger);
    }

    public async Task<IReadOnlyList<BlockedUserDto>> GetBlockedAsync(Guid userId)
    {
        return await _context.UserBlocks
            .Where(x => x.BlockerId == userId)
            .OrderBy(x => x.Blocked.FullName)
            .Select(x => new BlockedUserDto { Id = x.BlockedId, FullName = x.Blocked.FullName })
            .ToListAsync();
    }

    public async Task BlockAsync(Guid userId, Guid blockedId)
    {
        if (userId == blockedId)
            throw new InvalidOperationException("You cannot block yourself.");

        if (!await _context.Users.AnyAsync(x => x.Id == blockedId))
            throw new KeyNotFoundException("User not found.");

        // Blocking twice, even at the same moment, is fine.
        await _context.Database.ExecuteSqlAsync($"""
            INSERT INTO "UserBlocks" ("BlockerId", "BlockedId", "CreatedAt")
            VALUES ({userId}, {blockedId}, {DateTimeOffset.UtcNow})
            ON CONFLICT DO NOTHING
            """);
    }

    public Task UnblockAsync(Guid userId, Guid blockedId) =>
        _context.UserBlocks
            .Where(x => x.BlockerId == userId && x.BlockedId == blockedId)
            .ExecuteDeleteAsync();

    public async Task<IReadOnlyList<AdminUserDto>> GetAllForAdminAsync()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        var result = new List<AdminUserDto>(users.Count);

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);

            result.Add(new AdminUserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email ?? string.Empty,
                Roles = roles.ToList(),
                IsBlocked = user.IsBlocked,
                CreatedAt = user.CreatedAt
            });
        }

        return result;
    }

    public async Task<AdminUserDto> AdminUpdateRoleAsync(Guid currentAdminUserId, Guid targetUserId, string role)
    {
        if (string.IsNullOrWhiteSpace(role))
            throw new ArgumentException("Role is required.");

        var normalizedRole = role.Trim();

        if (normalizedRole != AppRoles.Admin && normalizedRole != AppRoles.User)
            throw new ArgumentException("Invalid role.");

        if (currentAdminUserId == targetUserId && normalizedRole != AppRoles.Admin)
            throw new InvalidOperationException("You cannot remove your own admin role.");

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Id == targetUserId);

        if (user is null)
            throw new KeyNotFoundException("User not found.");

        var currentRoles = await _userManager.GetRolesAsync(user);

        if (currentRoles.Count > 0)
        {
            var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);
            if (!removeResult.Succeeded)
            {
                var errors = string.Join("; ", removeResult.Errors.Select(x => x.Description));
                throw new InvalidOperationException($"Failed to remove existing roles. {errors}");
            }
        }

        var addResult = await _userManager.AddToRoleAsync(user, normalizedRole);
        if (!addResult.Succeeded)
        {
            var errors = string.Join("; ", addResult.Errors.Select(x => x.Description));
            throw new InvalidOperationException($"Failed to assign role. {errors}");
        }

        var updatedRoles = await _userManager.GetRolesAsync(user);

        return new AdminUserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? string.Empty,
            Roles = updatedRoles.ToList(),
            IsBlocked = user.IsBlocked,
            CreatedAt = user.CreatedAt
        };
    }

    public async Task<AdminUserDto> AdminUpdateBlockStatusAsync(Guid currentAdminUserId, Guid targetUserId, bool isBlocked)
    {
        if (currentAdminUserId == targetUserId && isBlocked)
            throw new InvalidOperationException("You cannot block your own account.");

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Id == targetUserId);

        if (user is null)
            throw new KeyNotFoundException("User not found.");

        user.IsBlocked = isBlocked;
        await _context.SaveChangesAsync();

        var updatedRoles = await _userManager.GetRolesAsync(user);

        return new AdminUserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? string.Empty,
            Roles = updatedRoles.ToList(),
            IsBlocked = user.IsBlocked,
            CreatedAt = user.CreatedAt
        };
    }
}