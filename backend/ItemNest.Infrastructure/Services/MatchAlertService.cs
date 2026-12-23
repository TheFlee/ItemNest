using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ItemNest.Infrastructure.Services;

public class MatchAlertService(ItemNestDbContext context, ILogger<MatchAlertService> logger) : IMatchAlertService
{
    /// <summary>
    /// Higher than what the post page shows: category, colour and day alone reach that, and an alert
    /// for every black wallet would soon be ignored.
    /// </summary>
    private const int MinimumScore = 60;

    private const int MaxAlertsPerPost = 20;
    private const int MaxListed = 30;

    public async Task AlertOwnersOfMatchesAsync(Guid postId)
    {
        try
        {
            await CreateAlertsAsync(postId);
        }
        catch (Exception exception)
        {
            // The post itself is saved, and its matches still show on its page.
            logger.LogError(exception, "Could not create match alerts for post {PostId}", postId);
        }
    }

    public async Task<IReadOnlyList<MatchAlertDto>> GetAsync(Guid userId)
    {
        return await context.MatchAlerts
            .AsNoTracking()
            .Where(x => x.Post.UserId == userId)
            .Where(x => x.Post.Status == PostStatus.Open && x.Match.Status == PostStatus.Open)
            .OrderByDescending(x => x.CreatedAt)
            .Take(MaxListed)
            .Select(x => new MatchAlertDto
            {
                Id = x.Id,
                IsRead = x.IsRead,
                CreatedAt = x.CreatedAt,
                PostSlug = x.Post.Slug,
                PostTitle = x.Post.Title,
                MatchSlug = x.Match.Slug,
                MatchTitle = x.Match.Title,
                MatchType = x.Match.Type,
                MatchLocation = x.Match.Location,
                MatchImageUrl = x.Match.Images.OrderBy(i => i.CreatedAt).Select(i => i.ImageUrl).FirstOrDefault()
            })
            .ToListAsync();
    }

    public Task MarkAllReadAsync(Guid userId) =>
        context.MatchAlerts
            .Where(x => x.Post.UserId == userId && !x.IsRead)
            .ExecuteUpdateAsync(x => x.SetProperty(alert => alert.IsRead, true));

    private async Task CreateAlertsAsync(Guid postId)
    {
        var post = await context.ItemPosts.AsNoTracking().FirstAsync(x => x.Id == postId);
        if (post.Status != PostStatus.Open)
            return;

        var candidates = await context.ItemPosts
            .AsNoTracking()
            .PossibleMatchesFor(post)
            .Where(x => !context.MatchAlerts.Any(alert => alert.PostId == x.Id && alert.MatchId == postId))
            .Where(x => !context.UserBlocks.Any(block =>
                (block.BlockerId == x.UserId && block.BlockedId == post.UserId)
                || (block.BlockerId == post.UserId && block.BlockedId == x.UserId)))
            .ToListAsync();

        var matches = candidates
            .Select(candidate => (candidate.Id, Score: PostMatcher.Score(post, candidate)))
            .Where(x => x.Score >= MinimumScore)
            .OrderByDescending(x => x.Score)
            .Take(MaxAlertsPerPost);

        context.MatchAlerts.AddRange(matches.Select(x => new MatchAlert
        {
            Id = Guid.NewGuid(),
            PostId = x.Id,
            MatchId = postId,
            CreatedAt = DateTimeOffset.UtcNow
        }));
        await context.SaveChangesAsync();
    }
}
