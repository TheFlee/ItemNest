using System.Linq.Expressions;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;

namespace ItemNest.Application.Mappings;

public static class DtoMappings
{
    /// <summary>An expression, so EF Core can translate it to SQL.</summary>
    public static readonly Expression<Func<Report, ReportDto>> ReportToDto = report => new ReportDto
    {
        Id = report.Id,
        ReporterUserId = report.ReporterUserId,
        ReporterFullName = report.ReporterUser.FullName,
        ItemPostId = report.ItemPostId,
        ItemPostTitle = report.ItemPost.Title,
        ItemPostSlug = report.ItemPost.Slug,
        Reason = report.Reason,
        Description = report.Description,
        Status = report.Status,
        CreatedAt = report.CreatedAt,
        ReviewedAt = report.ReviewedAt,
        ReviewedByUserId = report.ReviewedByUserId
    };

    public static CategoryDto ToDto(this Category category) => new()
    {
        Id = category.Id,
        Name = category.Name
    };

    public static ItemImageDto ToDto(this ItemImage image) => new()
    {
        Id = image.Id,
        ImageUrl = image.ImageUrl,
        CreatedAt = image.CreatedAt
    };

    /// <summary>Requires <see cref="ChatMessage.Sender"/> to be loaded.</summary>
    public static ChatMessageDto ToDto(this ChatMessage message) => new()
    {
        Id = message.Id,
        ChatId = message.ChatId,
        SenderId = message.SenderId,
        SenderFullName = message.Sender.FullName,
        Content = message.Content,
        SentAt = message.SentAt,
        IsRead = message.IsRead
    };

    /// <summary>Requires <see cref="ItemClaim.Claimant"/> to be loaded.</summary>
    public static ClaimDto ToDto(this ItemClaim claim, Guid? chatId) => new()
    {
        Id = claim.Id,
        ItemPostId = claim.ItemPostId,
        ChatId = chatId,
        ClaimantId = claim.ClaimantId,
        ClaimantFullName = claim.Claimant.FullName,
        Details = claim.Details,
        Reward = claim.Reward,
        Status = claim.Status,
        CreatedAt = claim.CreatedAt
    };

    /// <summary>Requires the post's category, user and images to be loaded.</summary>
    public static ItemPostDto ToDto(this ItemPost post) => new()
    {
        Id = post.Id,
        Slug = post.Slug,
        Title = post.Title,
        Description = post.Description,
        Type = post.Type,
        Status = post.Status,
        Color = post.Color,
        Location = post.Location,
        Latitude = post.Latitude,
        Longitude = post.Longitude,
        EventDate = post.EventDate,
        CreatedAt = post.CreatedAt,
        UpdatedAt = post.UpdatedAt,
        CategoryId = post.CategoryId,
        CategoryName = post.Category.Name,
        Reward = post.Reward,
        UserId = post.UserId,
        UserFullName = post.User.FullName,
        Images = post.Images.Select(ToDto).ToList()
    };

    /// <summary>
    /// Three decimals are about 100 meters. Posts are public and people mark places such as their
    /// own street, so the exact point is not kept.
    /// </summary>
    private static double? Approximate(double? degrees) =>
        degrees is null ? null : Math.Round(degrees.Value, 3);

    public static ItemPost ToEntity(this CreateItemPostDto dto) => new()
    {
        Title = dto.Title,
        Description = dto.Description,
        Type = dto.Type,
        Status = PostStatus.Open,
        Color = dto.Color,
        Location = dto.Location,
        Latitude = Approximate(dto.Latitude),
        Longitude = Approximate(dto.Longitude),
        EventDate = dto.EventDate,
        CreatedAt = DateTimeOffset.UtcNow,
        CategoryId = dto.CategoryId,
        Reward = dto.Type == PostType.Lost ? dto.Reward : null
    };

    public static void ApplyTo(this UpdateItemPostDto dto, ItemPost post)
    {
        post.Title = dto.Title;
        post.Description = dto.Description;
        post.Color = dto.Color;
        post.Location = dto.Location;
        post.Latitude = Approximate(dto.Latitude);
        post.Longitude = Approximate(dto.Longitude);
        post.EventDate = dto.EventDate;
        post.CategoryId = dto.CategoryId;
        post.Reward = post.Type == PostType.Lost ? dto.Reward : null;
        post.Status = dto.Status ?? post.Status;
        post.UpdatedAt = DateTimeOffset.UtcNow;
    }
}
