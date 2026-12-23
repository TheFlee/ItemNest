namespace ItemNest.Domain.Entities;

/// <summary>Neither of the two can write to the other while this exists.</summary>
public class UserBlock
{
    public Guid BlockerId { get; set; }
    public AppUser Blocker { get; set; } = null!;
    public Guid BlockedId { get; set; }
    public AppUser Blocked { get; set; } = null!;
    public DateTimeOffset CreatedAt { get; set; }
}
