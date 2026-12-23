using ItemNest.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace ItemNest.Infrastructure.Data;

internal static class ReturnedItems
{
    /// <summary>How many items this person has returned to other people.</summary>
    public static Task<int> CountReturnedAsync(this ItemNestDbContext context, Guid userId) =>
        context.ItemPosts.CountAsync(x => x.ReturnedByUserId == userId && x.Status == PostStatus.Returned);
}
