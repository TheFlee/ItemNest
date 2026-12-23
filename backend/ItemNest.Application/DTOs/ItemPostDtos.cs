using ItemNest.Domain.Enums;

namespace ItemNest.Application.DTOs;

/// <summary>
/// Request model for creating a new lost or found item post.
/// </summary>
public class CreateItemPostDto
{
    /// <summary>
    /// Title of the post.
    /// </summary>
    /// <example>Lost black wallet near Genclik Mall</example>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// Detailed description of the item.
    /// </summary>
    /// <example>Black leather wallet with ID card and bank cards inside.</example>
    public string Description { get; set; } = string.Empty;

    /// <summary>
    /// Type of the post: Lost or Found.
    /// </summary>
    /// <example>Lost</example>
    public PostType Type { get; set; }

    /// <summary>
    /// Color of the item.
    /// </summary>
    /// <example>Black</example>
    public ItemColor Color { get; set; }

    /// <summary>
    /// Location where the item was lost or found.
    /// </summary>
    /// <example>Genclik Mall, Baku</example>
    public string Location { get; set; } = string.Empty;

    /// <summary>
    /// Date and time when the event happened.
    /// </summary>
    /// <example>2026-03-10T14:30:00+04:00</example>
    public DateTimeOffset EventDate { get; set; }

    /// <summary>
    /// Category identifier of the item.
    /// </summary>
    /// <example>1</example>
    public int CategoryId { get; set; }

    /// <summary>
    /// What the owner offers for getting the item back, in manats. Kept only on lost posts.
    /// </summary>
    /// <example>50</example>
    public int? Reward { get; set; }

    /// <summary>
    /// Point on the map, empty when none was marked. Rounded to about 100 meters when saved.
    /// </summary>
    /// <example>40.409</example>
    public double? Latitude { get; set; }

    /// <summary>
    /// Always set together with Latitude.
    /// </summary>
    /// <example>49.867</example>
    public double? Longitude { get; set; }
}

/// <summary>
/// Request model for updating an existing item post.
/// </summary>
public class UpdateItemPostDto
{
    /// <summary>
    /// Updated title of the post.
    /// </summary>
    /// <example>Lost black wallet near metro station</example>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// Updated detailed description of the item.
    /// </summary>
    /// <example>Black leather wallet with ID card, found or lost near the metro entrance.</example>
    public string Description { get; set; } = string.Empty;

    /// <summary>
    /// Updated color of the item.
    /// </summary>
    /// <example>Black</example>
    public ItemColor Color { get; set; }

    /// <summary>
    /// Updated location of the event.
    /// </summary>
    /// <example>28 May metro station, Baku</example>
    public string Location { get; set; } = string.Empty;

    /// <summary>
    /// Updated event date.
    /// </summary>
    /// <example>2026-03-10T16:00:00+04:00</example>
    public DateTimeOffset EventDate { get; set; }

    /// <summary>
    /// Updated category identifier.
    /// </summary>
    /// <example>1</example>
    public int CategoryId { get; set; }

    /// <summary>
    /// Updated reward, empty to remove it, in manats. Kept only on lost posts.
    /// </summary>
    /// <example>50</example>
    public int? Reward { get; set; }

    /// <summary>
    /// Point on the map, empty when none was marked. Rounded to about 100 meters when saved.
    /// </summary>
    /// <example>40.409</example>
    public double? Latitude { get; set; }

    /// <summary>
    /// Always set together with Latitude.
    /// </summary>
    /// <example>49.867</example>
    public double? Longitude { get; set; }

    /// <summary>
    /// Updated status of the post.
    /// </summary>
    /// <example>Returned</example>
    public PostStatus? Status { get; set; }

    /// <summary>
    /// Who brought a lost item back. Must have written to the owner about this post.
    /// </summary>
    public Guid? ReturnedByUserId { get; set; }
}

/// <summary>
/// Response model representing an item post.
/// </summary>
public class ItemPostDto
{
    /// <summary>
    /// Unique identifier of the item post.
    /// </summary>
    /// <example>3f10e9c2-f8c3-4f92-a7a2-9306c6a1d123</example>
    public Guid Id { get; set; }

    /// <summary>
    /// URL-friendly slug for the post.
    /// </summary>
    /// <example>lost-black-wallet-near-genclik-mall-a1b2c3</example>
    public string Slug { get; set; } = string.Empty;

    /// <summary>
    /// Title of the post.
    /// </summary>
    /// <example>Lost black wallet near Genclik Mall</example>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// Detailed description of the item.
    /// </summary>
    /// <example>Black leather wallet with ID card and bank cards inside.</example>
    public string Description { get; set; } = string.Empty;

    /// <summary>
    /// Type of the post: Lost or Found.
    /// </summary>
    /// <example>Lost</example>
    public PostType Type { get; set; }

    /// <summary>
    /// Current status of the post.
    /// </summary>
    /// <example>Open</example>
    public PostStatus Status { get; set; }

    /// <summary>
    /// Color of the item.
    /// </summary>
    /// <example>Black</example>
    public ItemColor Color { get; set; }

    /// <summary>
    /// Location where the item was lost or found.
    /// </summary>
    /// <example>Genclik Mall, Baku</example>
    public string Location { get; set; } = string.Empty;

    /// <summary>
    /// Date and time when the event happened.
    /// </summary>
    /// <example>2026-03-10T14:30:00+04:00</example>
    public DateTimeOffset EventDate { get; set; }

    /// <summary>
    /// Date and time when the post was created.
    /// </summary>
    /// <example>2026-03-10T15:00:00+04:00</example>
    public DateTimeOffset CreatedAt { get; set; }

    /// <summary>
    /// Date and time when the post was last updated.
    /// </summary>
    /// <example>2026-03-11T09:20:00+04:00</example>
    public DateTimeOffset? UpdatedAt { get; set; }

    /// <summary>
    /// Category identifier of the item.
    /// </summary>
    /// <example>1</example>
    public int CategoryId { get; set; }

    /// <summary>
    /// What the owner offers for getting the item back, in manats. Kept only on lost posts.
    /// </summary>
    /// <example>50</example>
    public int? Reward { get; set; }

    /// <summary>
    /// Point on the map, empty when none was marked. Rounded to about 100 meters when saved.
    /// </summary>
    /// <example>40.409</example>
    public double? Latitude { get; set; }

    /// <summary>
    /// Always set together with Latitude.
    /// </summary>
    /// <example>49.867</example>
    public double? Longitude { get; set; }

    /// <summary>
    /// Name of the category.
    /// </summary>
    /// <example>Wallet</example>
    public string CategoryName { get; set; } = string.Empty;

    /// <summary>
    /// Identifier of the post owner.
    /// </summary>
    /// <example>5b8a2d90-77f4-4c8d-9463-9483fc7b1f88</example>
    public Guid UserId { get; set; }

    /// <summary>
    /// Full name of the post owner.
    /// </summary>
    /// <example>Firudin Hesenli</example>
    public string UserFullName { get; set; } = string.Empty;

    /// <summary>
    /// How many items the post owner has returned to other people. Filled only when one post is requested.
    /// </summary>
    /// <example>3</example>
    public int UserReturnedCount { get; set; }

    /// <summary>
    /// URL of the primary image attached to the post.
    /// </summary>
    /// <example>/uploads/itemposts/2c276912-318f-4526-ae59-2d3d704f5571.webp</example>
    public string PrimaryImageUrl { get; set; } = string.Empty;

    /// <summary>
    /// Indicates whether the current authenticated user owns this post.
    /// </summary>
    /// <example>false</example>
    public bool IsOwner { get; set; }

    /// <summary>
    /// Indicates whether the current authenticated user has favorited this post.
    /// </summary>
    /// <example>true</example>
    public bool IsFavorited { get; set; }

    /// <summary>
    /// List of images attached to the post.
    /// </summary>
    public List<ItemImageDto> Images { get; set; } = new();

}

/// <summary>
/// Query model used for filtering item posts.
/// </summary>
public class ItemPostFilterDto
{
    public PostType? Type { get; set; }
    public PostStatus? Status { get; set; }
    public ItemColor? Color { get; set; }

    /// <summary>
    /// True to show only posts that offer a reward.
    /// </summary>
    public bool HasReward { get; set; }

    public int? CategoryId { get; set; }
    public string Location { get; set; } = string.Empty;
    public string SearchTerm { get; set; } = string.Empty;

    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string SortBy { get; set; } = "createdAt";
    public string SortDirection { get; set; } = "desc";

}

/// <summary>
/// A post as shown on the map.
/// </summary>
public class MapPostDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public PostType Type { get; set; }
    public string Location { get; set; } = string.Empty;

    /// <summary>
    /// In manats.
    /// </summary>
    public int? Reward { get; set; }

    public double Latitude { get; set; }
    public double Longitude { get; set; }
}
