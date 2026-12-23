using ItemNest.Domain.Enums;

namespace ItemNest.Application.DTOs;

/// <summary>
/// Request model for telling a finder that their found item is yours.
/// </summary>
public class CreateClaimDto
{
    /// <summary>
    /// Something only the owner would know. The finder gets it as a chat message.
    /// </summary>
    /// <example>There is a photo of a dog behind the bank cards.</example>
    public string Details { get; set; } = string.Empty;

    /// <summary>
    /// What the owner offers the finder, in manats.
    /// </summary>
    /// <example>50</example>
    public int? Reward { get; set; }
}

/// <summary>
/// Request model for the finder's answer to a claim.
/// </summary>
public class AnswerClaimDto
{
    /// <summary>
    /// Accepted or Declined. The finder can change the answer while the post is open.
    /// </summary>
    /// <example>1</example>
    public ClaimStatus Status { get; set; }
}

/// <summary>
/// Response model of a claim, for the finder and the person who made it.
/// </summary>
public class ClaimDto
{
    public Guid Id { get; set; }
    public Guid ItemPostId { get; set; }

    /// <summary>
    /// Chat between the finder and the person who made the claim. Empty after old chats are deleted.
    /// </summary>
    public Guid? ChatId { get; set; }

    public Guid ClaimantId { get; set; }
    public string ClaimantFullName { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;

    /// <summary>
    /// In manats.
    /// </summary>
    public int? Reward { get; set; }

    public ClaimStatus Status { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
