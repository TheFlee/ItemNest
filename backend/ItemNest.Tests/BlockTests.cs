using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.SignalR.Client;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class BlockTests(ApiFactory factory)
{
    private static Task<HttpResponseMessage> StartChatAsync(HttpClient client, Guid postId) =>
        client.PostAsJsonAsync("/api/chats", new { itemPostId = postId });

    private static async Task<ChatDto> GetOnlyChatAsync(HttpClient client) =>
        Assert.Single((await client.GetFromJsonAsync<List<ChatDto>>("/api/chats"))!);

    [Fact]
    public async Task Block_StopsMessagesInBothDirectionsUntilItIsLifted()
    {
        var (owner, ownerAuth) = await factory.SignUpAsync();
        var (other, otherAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var chat = await (await StartChatAsync(other, post.Id)).ReadAsync<ChatDto>();
        Assert.True(chat.CanMessage);
        await using var ownerHub = await factory.ConnectToChatAsync(ownerAuth);
        await using var otherHub = await factory.ConnectToChatAsync(otherAuth);

        var response = await owner.PutAsync($"/api/users/{otherAuth.UserId}/block", null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        await Assert.ThrowsAsync<HubException>(() => otherHub.InvokeAsync("SendMessage", chat.Id, "Hello?"));
        await Assert.ThrowsAsync<HubException>(() => ownerHub.InvokeAsync("SendMessage", chat.Id, "Hello?"));
        var forOwner = await GetOnlyChatAsync(owner);
        var forOther = await GetOnlyChatAsync(other);
        Assert.Equal((false, true), (forOwner.CanMessage, forOwner.IsBlockedByMe));
        Assert.Equal((false, false), (forOther.CanMessage, forOther.IsBlockedByMe));

        await owner.DeleteAsync($"/api/users/{otherAuth.UserId}/block");

        await otherHub.InvokeAsync("SendMessage", chat.Id, "Hello again");
        Assert.True((await GetOnlyChatAsync(owner)).CanMessage);
    }

    [Fact]
    public async Task Block_StopsNewChatsAndClaimsOnOtherPosts()
    {
        var (finder, _) = await factory.SignUpAsync();
        var (other, otherAuth) = await factory.SignUpAsync();
        var post = await finder.CreatePostAsync("Found wallet", type: PostType.Found);
        await finder.PutAsync($"/api/users/{otherAuth.UserId}/block", null);

        var chat = await StartChatAsync(other, post.Id);
        var claim = await other.PostAsJsonAsync($"/api/itemposts/{post.Id}/claims", new { details = "It is mine, really" });

        Assert.Equal(HttpStatusCode.Forbidden, chat.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, claim.StatusCode);
        Assert.Empty((await finder.GetFromJsonAsync<List<ChatDto>>("/api/chats"))!);
    }

    [Fact]
    public async Task Block_StopsAClaimInAChatThatAlreadyExists()
    {
        var (finder, _) = await factory.SignUpAsync();
        var (other, otherAuth) = await factory.SignUpAsync();
        var post = await finder.CreatePostAsync("Found wallet", type: PostType.Found);
        await StartChatAsync(other, post.Id);
        await finder.PutAsync($"/api/users/{otherAuth.UserId}/block", null);

        var claim = await other.PostAsJsonAsync($"/api/itemposts/{post.Id}/claims", new { details = "It is mine, really" });

        Assert.Equal(HttpStatusCode.Forbidden, claim.StatusCode);
    }

    [Fact]
    public async Task BlockedList_ShowsOnlyThePeopleIBlocked()
    {
        var (me, _) = await factory.SignUpAsync();
        var (other, otherAuth) = await factory.SignUpAsync();
        await me.PutAsync($"/api/users/{otherAuth.UserId}/block", null);
        await me.PutAsync($"/api/users/{otherAuth.UserId}/block", null);

        var mine = Assert.Single((await me.GetFromJsonAsync<List<BlockedUserDto>>("/api/users/me/blocked"))!);

        Assert.Equal((otherAuth.UserId, "Test User"), (mine.Id, mine.FullName));
        Assert.Empty((await other.GetFromJsonAsync<List<BlockedUserDto>>("/api/users/me/blocked"))!);
    }

    [Fact]
    public async Task Block_RejectsMyselfAndUnknownPeople()
    {
        var (me, auth) = await factory.SignUpAsync();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await me.PutAsync($"/api/users/{auth.UserId}/block", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await me.PutAsync($"/api/users/{Guid.NewGuid()}/block", null)).StatusCode);
    }
}
