using ItemNest.Domain.Enums;

namespace ItemNest.Application.DTOs;

/// <summary>Someone posted what may be the other half of my post.</summary>
public class MatchAlertDto
{
    public Guid Id { get; set; }
    public bool IsRead { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    /// <summary>My post.</summary>
    public string PostSlug { get; set; } = string.Empty;
    public string PostTitle { get; set; } = string.Empty;

    /// <summary>The newer post that may be about the same item.</summary>
    public string MatchSlug { get; set; } = string.Empty;
    public string MatchTitle { get; set; } = string.Empty;
    public PostType MatchType { get; set; }
    public string MatchLocation { get; set; } = string.Empty;
    public string? MatchImageUrl { get; set; }
}
