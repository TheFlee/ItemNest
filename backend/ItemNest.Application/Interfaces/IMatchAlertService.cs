using ItemNest.Application.DTOs;

namespace ItemNest.Application.Interfaces;

public interface IMatchAlertService
{
    /// <summary>Alerts the owners of older posts that match this new or edited one. Never fails.</summary>
    Task AlertOwnersOfMatchesAsync(Guid postId);

    /// <summary>The newest alerts whose two posts are both still open.</summary>
    Task<IReadOnlyList<MatchAlertDto>> GetAsync(Guid userId);

    Task MarkAllReadAsync(Guid userId);
}
