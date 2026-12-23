using ItemNest.Application.DTOs;
using ItemNest.Application.Exceptions;
using ItemNest.Application.Interfaces;
using ItemNest.Application.Mappings;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ItemNest.Infrastructure.Services;

public class ClaimService(ItemNestDbContext context, IChatService chatService) : IClaimService
{
    private const string AlreadyClaimed = "You have already claimed this item.";
    private const string AlreadyAccepted = "You have already accepted another person's claim. Decline it first.";

    public async Task<(ClaimDto Claim, ChatMessageDto Message)> CreateAsync(
        Guid postId, Guid claimantId, CreateClaimDto dto)
    {
        var post = await context.ItemPosts.AsNoTracking().FirstOrDefaultAsync(x => x.Id == postId)
            ?? throw new KeyNotFoundException("Post not found.");

        if (post.Type != PostType.Found)
            throw new InvalidOperationException("Only found items can be claimed.");

        if (post.UserId == claimantId)
            throw new InvalidOperationException("You cannot claim an item you found yourself.");

        if (post.Status != PostStatus.Open)
            throw new InvalidOperationException("This post is no longer open.");

        await context.EnsureCanContactAsync(claimantId, post.UserId);

        // Without this limit, someone could keep guessing until the description fits.
        if (await context.ItemClaims.AnyAsync(x => x.ItemPostId == postId && x.ClaimantId == claimantId))
            throw new InvalidOperationException(AlreadyClaimed);

        var chat = await chatService.GetOrCreateAsync(postId, claimantId);

        var claim = new ItemClaim
        {
            Id = Guid.NewGuid(),
            ItemPostId = postId,
            ClaimantId = claimantId,
            Details = dto.Details.Trim(),
            Reward = dto.Reward,
            Status = ClaimStatus.Pending,
            CreatedAt = DateTimeOffset.UtcNow
        };
        var message = new ChatMessage
        {
            Id = Guid.NewGuid(),
            ChatId = chat.Id,
            SenderId = claimantId,
            Content = claim.Details,
            SentAt = claim.CreatedAt
        };
        context.ItemClaims.Add(claim);
        context.ChatMessages.Add(message);
        await SaveAsync(AlreadyClaimed);

        await context.Entry(claim).Reference(x => x.Claimant).LoadAsync();
        await context.Entry(message).Reference(x => x.Sender).LoadAsync();

        return (claim.ToDto(chat.Id), message.ToDto());
    }

    public async Task<IReadOnlyList<ClaimDto>> GetForPostAsync(Guid postId, Guid userId)
    {
        var claims = await context.ItemClaims
            .AsNoTracking()
            .Include(x => x.Claimant)
            .Where(x => x.ItemPostId == postId && (x.ClaimantId == userId || x.ItemPost.UserId == userId))
            .OrderBy(x => x.CreatedAt)
            .ToListAsync();

        var chatIds = await context.Chats
            .Where(x => x.ItemPostId == postId)
            .ToDictionaryAsync(x => x.InitiatorUserId, x => x.Id);

        return claims
            .Select(x => x.ToDto(chatIds.TryGetValue(x.ClaimantId, out var chatId) ? chatId : null))
            .ToList();
    }

    public async Task<ClaimDto> AnswerAsync(Guid claimId, Guid finderId, AnswerClaimDto dto)
    {
        var claim = await context.ItemClaims
            .Include(x => x.ItemPost)
            .Include(x => x.Claimant)
            .FirstOrDefaultAsync(x => x.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        if (claim.ItemPost.UserId != finderId)
            throw new ForbiddenException("Only the finder can answer this claim.");

        if (claim.ItemPost.Status != PostStatus.Open)
            throw new InvalidOperationException("This post is no longer open.");

        if (dto.Status == ClaimStatus.Accepted && await context.ItemClaims.AnyAsync(x =>
                x.ItemPostId == claim.ItemPostId && x.Id != claim.Id && x.Status == ClaimStatus.Accepted))
            throw new InvalidOperationException(AlreadyAccepted);

        claim.Status = dto.Status;
        await SaveAsync(AlreadyAccepted);

        var chatId = await context.Chats
            .Where(x => x.ItemPostId == claim.ItemPostId && x.InitiatorUserId == claim.ClaimantId)
            .Select(x => (Guid?)x.Id)
            .FirstOrDefaultAsync();

        return claim.ToDto(chatId);
    }

    /// <summary>The database also enforces both limits, for two requests at the same moment.</summary>
    private async Task SaveAsync(string duplicateMessage)
    {
        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException exception) when (exception.InnerException is Npgsql.PostgresException
                                                  { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation })
        {
            throw new InvalidOperationException(duplicateMessage);
        }
    }
}
