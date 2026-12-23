using ItemNest.Application.DTOs;

namespace ItemNest.Application.Interfaces;

public interface IClaimService
{
    /// <summary>Also sends the details to the finder as a chat message, which is returned with the claim.</summary>
    Task<(ClaimDto Claim, ChatMessageDto Message)> CreateAsync(Guid postId, Guid claimantId, CreateClaimDto dto);

    /// <summary>Every claim on the post for its finder; for anyone else only their own.</summary>
    Task<IReadOnlyList<ClaimDto>> GetForPostAsync(Guid postId, Guid userId);

    Task<ClaimDto> AnswerAsync(Guid claimId, Guid finderId, AnswerClaimDto dto);
}
