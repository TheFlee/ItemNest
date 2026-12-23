using ItemNest.Domain.Enums;

namespace ItemNest.Domain.Entities;

/// <summary>Someone says that a found item is theirs. The finder decides whether to believe it.</summary>
public class ItemClaim
{
    public Guid Id { get; set; }
    public Guid ItemPostId { get; set; }
    public ItemPost ItemPost { get; set; } = null!;
    public Guid ClaimantId { get; set; }
    public AppUser Claimant { get; set; } = null!;
    public string Details { get; set; } = null!;
    /// <summary>In manats, offered by the claimant. ItemNest does not handle the payment.</summary>
    public int? Reward { get; set; }
    public ClaimStatus Status { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
