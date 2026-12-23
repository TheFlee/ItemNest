namespace ItemNest.Domain.Entities;

/// <summary>Tells the owner of a post that a newer post may be about the same item.</summary>
public class MatchAlert
{
    public Guid Id { get; set; }
    public Guid PostId { get; set; }
    public ItemPost Post { get; set; } = null!;
    public Guid MatchId { get; set; }
    public ItemPost Match { get; set; } = null!;
    public bool IsRead { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
