using System.Text.RegularExpressions;
using AutoMapper;
using ItemNest.Application.DTOs;
using ItemNest.Application.Exceptions;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ItemNest.Infrastructure.Services;

public class ItemPostService : IItemPostService
{
    private readonly ItemNestDbContext _context;
    private readonly IMapper _mapper;
    private readonly IImageStorage _imageStorage;
    private readonly ILogger<ItemPostService> _logger;

    public ItemPostService(
        ItemNestDbContext context,
        IMapper mapper,
        IImageStorage imageStorage,
        ILogger<ItemPostService> logger)
    {
        _context = context;
        _mapper = mapper;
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

        if (filter.CategoryId.HasValue)
        {
            query = query.Where(x => x.CategoryId == filter.CategoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.Location))
        {
            var pattern = ContainsPattern(filter.Location);
            query = query.Where(x => EF.Functions.ILike(x.Location, pattern, LikeEscape));
        }

        if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
        {
            var pattern = ContainsPattern(filter.SearchTerm);
            query = query.Where(x =>
                EF.Functions.ILike(x.Title, pattern, LikeEscape) ||
                EF.Functions.ILike(x.Description, pattern, LikeEscape));
        }

        query = ApplySorting(query, filter.SortBy, filter.SortDirection);

        var totalCount = await query.CountAsync();

        var items = await query
            .Skip((filter.PageNumber - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var itemDtos = _mapper.Map<List<ItemPostDto>>(items);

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

        var dto = _mapper.Map<ItemPostDto>(post);
        await EnrichPostDtosAsync([dto], currentUserId);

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

        var dto = _mapper.Map<ItemPostDto>(post);
        await EnrichPostDtosAsync([dto], currentUserId);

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

        var post = _mapper.Map<ItemPost>(dto);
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

        _mapper.Map(dto, post);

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

        var dtos = _mapper.Map<List<ItemPostDto>>(posts);
        await EnrichPostDtosAsync(dtos, userId);

        return dtos;
    }

    public async Task<IReadOnlyCollection<MatchedItemPostDto>> GetMatchesAsync(Guid postId, Guid requestingUserId)
    {
        var sourcePost = await _context.ItemPosts
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x => x.Id == postId);

        if (sourcePost is null)
            throw new KeyNotFoundException("Item post not found.");

        if (sourcePost.UserId != requestingUserId)
            throw new ForbiddenException("You are not allowed to view matches for this post.");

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

        var matches = new List<MatchedItemPostDto>();

        foreach (var candidate in candidatePosts)
        {
            var score = 0;
            var reasons = new List<string>();

            var hasSameCategory = candidate.CategoryId == sourcePost.CategoryId;
            var hasSameColor = candidate.Color == sourcePost.Color;
            var hasSimilarLocation = IsSimilarLocation(sourcePost.Location, candidate.Location);

            var dayDifference = Math.Abs((candidate.EventDate.Date - sourcePost.EventDate.Date).Days);
            var hasCloseDate = dayDifference <= 3;

            if (!hasSameCategory)
                continue;

            if (!hasSimilarLocation && !hasCloseDate)
                continue;

            if (hasSameCategory)
            {
                score += 40;
                reasons.Add("Same category");
            }

            if (hasSameColor)
            {
                score += 20;
                reasons.Add("Same color");
            }

            if (hasSimilarLocation)
            {
                score += 25;
                reasons.Add("Similar location");
            }

            if (hasCloseDate)
            {
                score += 15;
                reasons.Add("Close event date");
            }

            if (score == 0)
                continue;

            matches.Add(new MatchedItemPostDto
            {
                Id = candidate.Id,
                Slug = candidate.Slug,
                Title = candidate.Title,
                Description = candidate.Description,
                Location = candidate.Location,
                EventDate = candidate.EventDate,
                CategoryId = candidate.CategoryId,
                CategoryName = candidate.Category.Name,
                MatchScore = score,
                MatchReasons = reasons,
                Images = _mapper.Map<List<ItemImageDto>>(candidate.Images)
            });
        }

        return matches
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

        var dtos = _mapper.Map<List<ItemPostDto>>(posts);
        await EnrichPostDtosAsync(dtos, null);

        return dtos;
    }

    public async Task<ItemPostDto> AdminUpdateStatusAsync(Guid id, PostStatus status)
    {
        var post = await _context.ItemPosts.FirstOrDefaultAsync(x => x.Id == id);

        if (post is null)
            throw new KeyNotFoundException("Post not found.");

        post.Status = status;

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

    private const string LikeEscape = "\\";

    private static string ContainsPattern(string text)
    {
        var escaped = text.Trim()
            .Replace(LikeEscape, LikeEscape + LikeEscape)
            .Replace("%", LikeEscape + "%")
            .Replace("_", LikeEscape + "_");
        return $"%{escaped}%";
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

    private static bool IsSimilarLocation(string sourceLocation, string candidateLocation)
    {
        if (string.IsNullOrWhiteSpace(sourceLocation) || string.IsNullOrWhiteSpace(candidateLocation))
            return false;

        var source = sourceLocation.Trim().ToLowerInvariant();
        var candidate = candidateLocation.Trim().ToLowerInvariant();

        return source.Contains(candidate) || candidate.Contains(source);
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

    private async Task<string> GenerateUniqueSlugAsync(string title)
    {
        var baseSlug = SlugifyText(title);
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var slug = $"{baseSlug}-{GenerateRandomSuffix()}";
            if (!await _context.ItemPosts.AnyAsync(x => x.Slug == slug))
                return slug;
        }
        return $"{baseSlug}-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
    }
}