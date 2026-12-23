using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Application.Interfaces;

public interface IItemPostService
{
    Task<PagedResponseDto<ItemPostDto>> GetAllAsync(ItemPostFilterDto filter, Guid? currentUserId = null);
    /// <summary>The newest posts that fit the filter and have a point on the map. Ignores paging and sorting.</summary>
    Task<IReadOnlyList<MapPostDto>> GetForMapAsync(ItemPostFilterDto filter);
    Task<ItemPostDto> GetByIdAsync(Guid id, Guid? currentUserId = null);
    Task<ItemPostDto> GetBySlugAsync(string slug, Guid? currentUserId = null);
    Task<ItemPostDto> CreateAsync(Guid userId, CreateItemPostDto dto);
    Task<ItemPostDto> UpdateAsync(Guid userId, Guid id, UpdateItemPostDto dto);
    Task DeleteAsync(Guid userId, Guid id);
    Task<IReadOnlyList<ItemPostDto>> GetMyPostsAsync(Guid userId);
    Task<IReadOnlyCollection<MatchedItemPostDto>> GetMatchesAsync(Guid postId);

    Task<IReadOnlyList<ItemPostDto>> GetAllForAdminAsync();
    Task<ItemPostDto> AdminUpdateStatusAsync(Guid id, PostStatus status);
    Task AdminDeleteAsync(Guid id);
}