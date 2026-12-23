using ItemNest.Application.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace ItemNest.Infrastructure.Data;

public static class Blocks
{
    /// <summary>Does not say who blocked whom: the blocked person should not learn that from an error.</summary>
    public static async Task EnsureCanContactAsync(this ItemNestDbContext context, Guid first, Guid second)
    {
        if (await context.UserBlocks.AnyAsync(x =>
                (x.BlockerId == first && x.BlockedId == second) || (x.BlockerId == second && x.BlockedId == first)))
            throw new ForbiddenException("You cannot contact this person.");
    }
}
