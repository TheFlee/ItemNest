using ItemNest.Domain.Enums;

namespace ItemNest.Domain.Entities;

public class ItemPost
{
    public Guid Id { get; set; }
    public string Title { get; set; } = null!;
    public string Description { get; set; } = null!;
    public PostType Type { get; set; }
    public PostStatus Status { get; set; }
    public ItemColor Color { get; set; }
    public string Location { get; set; } = null!;
    /// <summary>Approximate, see DtoMappings. Set together with the longitude or not at all.</summary>
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTimeOffset EventDate { get; set; }
    /// <summary>In manats. Only lost posts have one; ItemNest does not handle the payment.</summary>
    public int? Reward { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
    public string Slug { get; set; } = null!;
    /// <summary>
    /// Who gave the item back to its owner. Empty when no second person was involved, so that
    /// nobody can raise their own returned count alone.
    /// </summary>
    public Guid? ReturnedByUserId { get; set; }
    public Guid UserId { get; set; }
    public AppUser User { get; set; } = null!;
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
    public ICollection<ItemImage> Images { get; set; } = new List<ItemImage>();
    public ICollection<Report> Reports { get; set; } = new List<Report>();
}