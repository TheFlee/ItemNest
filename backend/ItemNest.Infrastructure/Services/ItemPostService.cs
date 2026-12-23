using System.Text.RegularExpressions;
using ItemNest.Application.DTOs;
using ItemNest.Application.Exceptions;
using ItemNest.Application.Interfaces;
using ItemNest.Application.Mappings;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ItemNest.Infrastructure.Services;

public class ItemPostService : IItemPostService
{
    private const int MaxMapPosts = 500;

    private readonly ItemNestDbContext _context;
    private readonly IImageStorage _imageStorage;
    private readonly ILogger<ItemPostService> _logger;

    public ItemPostService(
        ItemNestDbContext context,
        IImageStorage imageStorage,
        ILogger<ItemPostService> logger)
    {
        _context = context;
        _imageStorage = imageStorage;
        _logger = logger;
    }

    public async Task<PagedResponseDto<ItemPostDto>> GetAllAsync(ItemPostFilterDto filter, Guid? currentUserId = null)
    {
        IQueryable<ItemPost> query = _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.User)
            .Include(x => x.Images);

        query = ApplyFilter(query, filter);
        query = ApplySorting(query, filter.SortBy, filter.SortDirection);

        var totalCount = await query.CountAsync();

        var items = await query
            .Skip((filter.PageNumber - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var itemDtos = items.Select(x => x.ToDto()).ToList();

        await EnrichPostDtosAsync(itemDtos, currentUserId);

        return new PagedResponseDto<ItemPostDto>
        {
            Items = itemDtos,
            PageNumber = filter.PageNumber,
            PageSize = filter.PageSize,
            TotalCount = totalCount,
            TotalPages = (int)Math.Ceiling(totalCount / (double)filter.PageSize)
        };
    }

    public async Task<IReadOnlyList<MapPostDto>> GetForMapAsync(ItemPostFilterDto filter)
    {
        return await ApplyFilter(_context.ItemPosts.AsNoTracking(), filter)
            .Where(x => x.Latitude != null && x.Longitude != null)
            .OrderByDescending(x => x.CreatedAt)
            .Take(MaxMapPosts)
            .Select(x => new MapPostDto
            {
                Id = x.Id,
                Slug = x.Slug,
                Title = x.Title,
                Type = x.Type,
                Location = x.Location,
                Reward = x.Reward,
                Latitude = x.Latitude!.Value,
                Longitude = x.Longitude!.Value
            })
            .ToListAsync();
    }

    public async Task<ItemPostDto> GetByIdAsync(Guid id, Guid? currentUserId = null)
    {
        var post = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.User)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        var dto = post.ToDto();
        await EnrichPostDtosAsync([dto], currentUserId);
        dto.UserReturnedCount = await _context.CountReturnedAsync(dto.UserId);

        return dto;
    }

    public async Task<ItemPostDto> GetBySlugAsync(string slug, Guid? currentUserId = null)
    {
        var post = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.User)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Slug == slug);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        var dto = post.ToDto();
        await EnrichPostDtosAsync([dto], currentUserId);
        dto.UserReturnedCount = await _context.CountReturnedAsync(dto.UserId);

        return dto;
    }

    public async Task<ItemPostDto> CreateAsync(Guid userId, CreateItemPostDto dto)
    {
        var categoryExists = await _context.Categories.AnyAsync(x => x.Id == dto.CategoryId);
        if (!categoryExists)
            throw new KeyNotFoundException("Category not found.");

        var userExists = await _context.Users.AnyAsync(x => x.Id == userId);
        if (!userExists)
            throw new KeyNotFoundException("User not found.");

        var post = dto.ToEntity();
        post.Id = Guid.NewGuid();
        post.UserId = userId;
        post.Slug = await GenerateUniqueSlugAsync(dto.Title);

        _context.ItemPosts.Add(post);
        await _context.SaveChangesAsync();

        return await GetByIdAsync(post.Id, userId);
    }

    public async Task<ItemPostDto> UpdateAsync(Guid userId, Guid id, UpdateItemPostDto dto)
    {
        var post = await _context.ItemPosts.FirstOrDefaultAsync(x => x.Id == id);
        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        if (post.UserId != userId)
            throw new ForbiddenException("You are not allowed to update this post.");

        var categoryExists = await _context.Categories.AnyAsync(x => x.Id == dto.CategoryId);
        if (!categoryExists)
            throw new KeyNotFoundException("Category not found.");

        var wasReturned = post.Status == PostStatus.Returned;
        dto.ApplyTo(post);
        await SetReturnedByAsync(post, wasReturned, dto.ReturnedByUserId);

        await _context.SaveChangesAsync();

        return await GetByIdAsync(post.Id, userId);
    }

    public async Task DeleteAsync(Guid userId, Guid id)
    {
        var post = await _context.ItemPosts
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        if (post.UserId != userId)
            throw new ForbiddenException("You are not allowed to delete this post.");

        await DeletePostAsync(post);
    }

    public async Task<IReadOnlyList<ItemPostDto>> GetMyPostsAsync(Guid userId)
    {
        var posts = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.User)
            .Include(x => x.Images)
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        var dtos = posts.Select(x => x.ToDto()).ToList();
        await EnrichPostDtosAsync(dtos, userId);

        return dtos;
    }

    public async Task<IReadOnlyCollection<MatchedItemPostDto>> GetMatchesAsync(Guid postId)
    {
        var sourcePost = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Id == postId);

        if (sourcePost is null)
            throw new KeyNotFoundException("Item post not found.");

        var oppositeType = sourcePost.Type == PostType.Lost
            ? PostType.Found
            : PostType.Lost;

        var minDate = sourcePost.EventDate.Date.AddDays(-30);
        var maxDate = sourcePost.EventDate.Date.AddDays(30);

        var candidatePosts = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.Images)
            .Where(x => x.Id != sourcePost.Id)
            .Where(x => x.UserId != sourcePost.UserId)
            .Where(x => x.Type == oppositeType)
            .Where(x => x.CategoryId == sourcePost.CategoryId)
            .Where(x => x.EventDate >= minDate && x.EventDate <= maxDate)
            .Where(x => x.Status == PostStatus.Open)
            .ToListAsync();

        return candidatePosts
            .Select(candidate => new MatchedItemPostDto
            {
                Id = candidate.Id,
                Slug = candidate.Slug,
                Title = candidate.Title,
                Description = candidate.Description,
                Location = candidate.Location,
                EventDate = candidate.EventDate,
                Reward = candidate.Reward,
                CategoryId = candidate.CategoryId,
                CategoryName = candidate.Category.Name,
                MatchScore = sourcePost.Type == PostType.Lost
                    ? PostMatcher.Score(sourcePost, candidate)
                    : PostMatcher.Score(candidate, sourcePost),
                Images = candidate.Images.Select(x => x.ToDto()).ToList()
            })
            .Where(x => x.MatchScore >= PostMatcher.MinimumScore)
            .OrderByDescending(x => x.MatchScore)
            .ThenByDescending(x => x.EventDate)
            .Take(10)
            .ToList();
    }

    public async Task<IReadOnlyList<ItemPostDto>> GetAllForAdminAsync()
    {
        var posts = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.User)
            .Include(x => x.Images)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        var dtos = posts.Select(x => x.ToDto()).ToList();
        await EnrichPostDtosAsync(dtos, null);

        return dtos;
    }

    public async Task<ItemPostDto> AdminUpdateStatusAsync(Guid id, PostStatus status)
    {
        var post = await _context.ItemPosts.FirstOrDefaultAsync(x => x.Id == id);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        var wasReturned = post.Status == PostStatus.Returned;
        post.Status = status;
        await SetReturnedByAsync(post, wasReturned, null);

        await _context.SaveChangesAsync();

        return await GetByIdAsync(post.Id, null);
    }

    public async Task AdminDeleteAsync(Guid id)
    {
        var post = await _context.ItemPosts
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        await DeletePostAsync(post);
    }

    private async Task SetReturnedByAsync(ItemPost post, bool wasReturned, Guid? helperId)
    {
        if (post.Status != PostStatus.Returned)
        {
            post.ReturnedByUserId = null;
            return;
        }

        if (post.Type == PostType.Found)
        {
            if (!wasReturned && await _context.ItemClaims.AnyAsync(x =>
                    x.ItemPostId == post.Id && x.Status == ClaimStatus.Accepted))
                post.ReturnedByUserId = post.UserId;
            return;
        }

        if (helperId is null)
            return;

        // The owner never starts a chat on their own post, so this also rules out naming themselves.
        if (!await _context.Chats.AnyAsync(x => x.ItemPostId == post.Id && x.InitiatorUserId == helperId))
            throw new InvalidOperationException("Choose someone who wrote to you about this post.");

        post.ReturnedByUserId = helperId;
    }

    private async Task DeletePostAsync(ItemPost post)
    {
        var favorites = await _context.Favorites
            .Where(x => x.ItemPostId == post.Id)
            .ToListAsync();

        var reports = await _context.Reports
            .Where(x => x.ItemPostId == post.Id)
            .ToListAsync();

        var images = await _context.ItemImages
            .Where(x => x.ItemPostId == post.Id)
            .ToListAsync();

        if (favorites.Count > 0)
        {
            _context.Favorites.RemoveRange(favorites);
        }

        if (reports.Count > 0)
        {
            _context.Reports.RemoveRange(reports);
        }

        if (images.Count > 0)
        {
            _context.ItemImages.RemoveRange(images);
        }

        _context.ItemPosts.Remove(post);

        await _context.SaveChangesAsync();

        // Files go last: a storage failure then leaves an unused file, not a post with broken images.
        foreach (var image in images)
        {
            try
            {
                await _imageStorage.DeleteAsync(image.StoredFileName);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Could not delete stored image {Key} of deleted post {PostId}",
                    image.StoredFileName, post.Id);
            }
        }
    }

    private async Task EnrichPostDtosAsync(List<ItemPostDto> posts, Guid? currentUserId)
    {
        if (posts.Count == 0)
            return;

        foreach (var post in posts)
        {
            post.PrimaryImageUrl = post.Images.FirstOrDefault()?.ImageUrl ?? string.Empty;
            post.IsOwner = currentUserId.HasValue && post.UserId == currentUserId.Value;
            post.IsFavorited = false;
        }

        if (!currentUserId.HasValue)
            return;

        var postIds = posts.Select(x => x.Id).ToList();

        var favoritedPostIds = await _context.Favorites
            .AsNoTracking()
            .Where(x => x.UserId == currentUserId.Value && postIds.Contains(x.ItemPostId))
            .Select(x => x.ItemPostId)
            .ToListAsync();

        var favoriteSet = favoritedPostIds.ToHashSet();

        foreach (var post in posts)
        {
            post.IsFavorited = favoriteSet.Contains(post.Id);
        }
    }

    private static IQueryable<ItemPost> ApplyFilter(IQueryable<ItemPost> query, ItemPostFilterDto filter)
    {
        if (filter.Type.HasValue)
        {
            query = query.Where(x => x.Type == filter.Type.Value);
        }

        if (filter.Status.HasValue)
        {
            query = query.Where(x => x.Status == filter.Status.Value);
        }
        else
        {
            query = query.Where(x => x.Status == PostStatus.Open);
        }

        if (filter.Color.HasValue)
        {
            query = query.Where(x => x.Color == filter.Color.Value);
        }

        if (filter.HasReward)
        {
            query = query.Where(x => x.Reward != null);
        }

        if (filter.CategoryId.HasValue)
        {
            query = query.Where(x => x.CategoryId == filter.CategoryId.Value);
        }

        foreach (var word in SearchText.Words(filter.Location ?? string.Empty))
        {
            query = query.Where(x =>
                SearchText.Translate(x.Location, SearchText.From, SearchText.To).ToLower().Contains(word));
        }

        foreach (var word in SearchText.Words(filter.SearchTerm ?? string.Empty))
        {
            query = query.Where(x =>
                SearchText.Translate(
                    x.Title + " " + x.Description + " " + x.Location + " " + x.Category.Name,
                    SearchText.From,
                    SearchText.To).ToLower().Contains(word));
        }

        return query;
    }

    private static IQueryable<ItemPost> ApplySorting(IQueryable<ItemPost> query, string? sortBy, string? sortDirection)
    {
        var normalizedSortBy = sortBy?.Trim().ToLower() ?? "createdat";
        var normalizedSortDirection = sortDirection?.Trim().ToLower() ?? "desc";

        var isAscending = normalizedSortDirection == "asc";

        return normalizedSortBy switch
        {
            "title" => isAscending
                ? query.OrderBy(x => x.Title)
                : query.OrderByDescending(x => x.Title),

            "eventdate" => isAscending
                ? query.OrderBy(x => x.EventDate)
                : query.OrderByDescending(x => x.EventDate),

            "createdat" or _ => isAscending
                ? query.OrderBy(x => x.CreatedAt)
                : query.OrderByDescending(x => x.CreatedAt)
        };
    }

    private static string SlugifyText(string text)
    {
        var lower = text.ToLowerInvariant().Trim();
        var noSpecial = Regex.Replace(lower, @"[^a-z0-9\s-]", "");
        var slug = Regex.Replace(noSpecial.Replace(' ', '-'), @"-+", "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "post" : slug;
    }

    private static string GenerateRandomSuffix()
    {
        const string chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        return new string(Enumerable.Range(0, 6)
            .Select(_ => chars[Random.Shared.Next(chars.Length)])
            .ToArray());
    }

    internal static string CreateSlug(string title) => $"{SlugifyText(title)}-{GenerateRandomSuffix()}";

    private async Task<string> GenerateUniqueSlugAsync(string title)
    {
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var slug = CreateSlug(title);
            if (!await _context.ItemPosts.AnyAsync(x => x.Slug == slug))
                return slug;
        }
        return $"{SlugifyText(title)}-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
    }
}