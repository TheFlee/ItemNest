using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class MatchAlertTests(ApiFactory factory)
{
    private static async Task<List<MatchAlertDto>> GetAlertsAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<MatchAlertDto>>("/api/alerts"))!;

    /// <summary>A name that no other test uses, so that their posts do not match.</summary>
    private static string NewItem() => $"brand{Guid.NewGuid():N}";

    [Fact]
    public async Task NewPost_AlertsWhoeverPostedAMatchEarlier()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var item = NewItem();
        var lost = await loser.CreatePostAsync($"Lost {item}", item);

        var found = await finder.CreatePostAsync($"Found {item}", item, PostType.Found);

        var alert = Assert.Single(await GetAlertsAsync(loser));
        Assert.Equal((lost.Slug, lost.Title), (alert.PostSlug, alert.PostTitle));
        Assert.Equal((found.Slug, found.Title), (alert.MatchSlug, alert.MatchTitle));
        Assert.Equal(PostType.Found, alert.MatchType);
        Assert.False(alert.IsRead);
        // The finder already sees the match under the post they just made.
        Assert.Empty(await GetAlertsAsync(finder));
    }

    [Fact]
    public async Task NewPost_DoesNotAlertAboutWeakMatches()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var (lostPlace, foundPlace) = (NewItem(), NewItem());
        await loser.CreatePostAsync($"Lost {NewItem()}", lostPlace);

        // Same category, colour and day, but nothing else in common.
        await finder.CreatePostAsync($"Found {NewItem()}", foundPlace, PostType.Found);

        Assert.Empty(await GetAlertsAsync(loser));
    }

    [Fact]
    public async Task EditedPost_AlertsOnceWhenItStartsToMatch()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var item = NewItem();
        await loser.CreatePostAsync($"Lost {item}", item);
        var found = await finder.CreatePostAsync("Found something", NewItem(), PostType.Found);
        Assert.Empty(await GetAlertsAsync(loser));

        found.Title = $"Found {item}";
        found.Location = item;
        (await finder.SetStatusAsync(found, PostStatus.Open)).EnsureSuccessStatusCode();
        (await finder.SetStatusAsync(found, PostStatus.Open)).EnsureSuccessStatusCode();

        Assert.Single(await GetAlertsAsync(loser));
    }

    [Fact]
    public async Task Alerts_AreMarkedReadOnlyForMe()
    {
        var (first, _) = await factory.SignUpAsync();
        var (second, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var item = NewItem();
        await first.CreatePostAsync($"Lost {item}", item);
        await second.CreatePostAsync($"Lost {item}", item);
        await finder.CreatePostAsync($"Found {item}", item, PostType.Found);

        Assert.Equal(HttpStatusCode.NoContent, (await first.PutAsync("/api/alerts/read", null)).StatusCode);

        Assert.True(Assert.Single(await GetAlertsAsync(first)).IsRead);
        Assert.False(Assert.Single(await GetAlertsAsync(second)).IsRead);
    }

    [Fact]
    public async Task Alerts_DisappearWhenEitherPostIsNoLongerOpen()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var item = NewItem();
        await loser.CreatePostAsync($"Lost {item}", item);
        var found = await finder.CreatePostAsync($"Found {item}", item, PostType.Found);

        (await finder.SetStatusAsync(found, PostStatus.Closed)).EnsureSuccessStatusCode();

        Assert.Empty(await GetAlertsAsync(loser));
    }

    [Fact]
    public async Task NewPost_DoesNotAlertPeopleWhoBlockedEachOther()
    {
        var (loser, _) = await factory.SignUpAsync();
        var (finder, finderAuth) = await factory.SignUpAsync();
        var item = NewItem();
        await loser.CreatePostAsync($"Lost {item}", item);
        await loser.PutAsync($"/api/users/{finderAuth.UserId}/block", null);

        await finder.CreatePostAsync($"Found {item}", item, PostType.Found);

        Assert.Empty(await GetAlertsAsync(loser));
    }

    [Fact]
    public async Task Alerts_NeedSignIn() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().GetAsync("/api/alerts")).StatusCode);
}
