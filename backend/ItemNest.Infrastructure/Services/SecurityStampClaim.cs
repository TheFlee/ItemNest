using System.Security.Cryptography;
using System.Text;
using ItemNest.Domain.Entities;

namespace ItemNest.Infrastructure.Services;

/// <summary>
/// Ties a token to the account's security stamp, so changing credentials revokes earlier tokens.
/// The stamp itself is a server-side secret, so tokens only carry its hash.
/// </summary>
public static class SecurityStampClaim
{
    public const string Type = "sst";

    public static string ValueFor(AppUser user) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(user.SecurityStamp ?? string.Empty)));
}
