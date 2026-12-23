using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class MapTests(ApiFactory factory)
{
    private static CreateItemPostDto NewPost(double? latitude, double? longitude, string title = "Keys") => new()
    {
        Title = title,
        Description = "Description",
        Type = PostType.Found,
        Color = ItemColor.Black,
        Location = "Baku",
        EventDate = DateTimeOffset.UtcNow,
        CategoryId = 1,
        Latitude = latitude,
        Longitude = longitude
    };

    private static UpdateItemPostDto Change(ItemPostDto post, double? latitude, double? longitude) => new()
    {
        Title = post.Title,
        Description = post.Description,
        Color = post.Color,
        Location = post.Location,
        EventDate = post.EventDate,
        CategoryId = post.CategoryId,
        Status = post.Status,
        Latitude = latitude,
        Longitude = longitude
    };

    [Fact]
    public async Task TheExactPoint_IsNeverSaved()
    {
        var (client, _) = await factory.SignUpAsync();

        var created = await (await client.PostAsJsonAsync("/api/itemposts", NewPost(40.4093128, 49.8671456)))
            .ReadAsync<ItemPostDto>();

        var shown = await factory.CreateClient().GetFromJsonAsync<ItemPostDto>($"/api/itemposts/{created.Id}");
        Assert.Equal((40.409, 49.867), (shown!.Latitude, shown.Longitude));
    }

    [Theory]
    [InlineData(40.4, null)]
    [InlineData(null, 49.8)]
    [InlineData(90.1, 49.8)]
    [InlineData(40.4, -180.1)]
    public async Task HalfAPointOrOneOutsideTheWorld_IsRejected(double? latitude, double? longitude)
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("/api/itemposts", NewPost(latitude, longitude))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", Change(post, latitude, longitude))).StatusCode);
    }

    [Fact]
    public async Task TheAuthor_CanMoveAndRemoveThePoint()
    {
        var (client, _) = await factory.SignUpAsync();
        var post = await client.CreatePostAsync();

        var moved = await (await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", Change(post, 40.37251, 49.84999)))
            .ReadAsync<ItemPostDto>();
        var removed = await (await client.PutAsJsonAsync($"/api/itemposts/{post.Id}", Change(post, null, null)))
            .ReadAsync<ItemPostDto>();

        Assert.Equal((40.373, 49.85), (moved.Latitude, moved.Longitude));
        Assert.Null(removed.Latitude);
        Assert.Null(removed.Longitude);
    }

    [Fact]
    public async Task TheMap_ShowsOpenPostsWithAPoint_AndFollowsTheFilters()
    {
        var (client, _) = await factory.SignUpAsync();
        var word = $"map{Guid.NewGuid():N}";
        async Task<ItemPostDto> PostAsync(double? latitude, double? longitude) =>
            await (await client.PostAsJsonAsync("/api/itemposts", NewPost(latitude, longitude, $"Keys {word}")))
                .ReadAsync<ItemPostDto>();
        var shown = await PostAsync(40.4, 49.8);
        await PostAsync(null, null);
        var closed = await PostAsync(40.4, 49.8);
        (await client.SetStatusAsync(closed, PostStatus.Closed)).EnsureSuccessStatusCode();
        async Task<List<MapPostDto>> MapAsync(string query) =>
            (await factory.CreateClient().GetFromJsonAsync<List<MapPostDto>>($"/api/itemposts/map?{query}"))!;

        var point = Assert.Single(await MapAsync($"searchTerm={word}"));

        Assert.Equal((shown.Slug, 40.4, 49.8), (point.Slug, point.Latitude, point.Longitude));
        Assert.Empty(await MapAsync($"searchTerm={word}&type=0"));
    }
}
