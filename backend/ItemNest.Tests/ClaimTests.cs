using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;
using Microsoft.AspNetCore.SignalR.Client;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class ClaimTests(ApiFactory factory)
{
    private const string Details = "There is a photo of a dog behind the cards";

    private static Task<HttpResponseMessage> ClaimAsync(
        HttpClient client, Guid postId, string details = Details, int? reward = null) =>
        client.PostAsJsonAsync($"/api/itemposts/{postId}/claims", new { details, reward });

    private static Task<HttpResponseMessage> AnswerAsync(HttpClient client, Guid claimId, ClaimStatus status) =>
        client.PutAsJsonAsync($"/api/claims/{claimId}", new { status });

    private static async Task<List<ClaimDto>> GetClaimsAsync(HttpClient client, Guid postId) =>
        await (await client.GetAsync($"/api/itemposts/{postId}/claims")).ReadAsync<List<ClaimDto>>();

    private async Task<(HttpClient Finder, HttpClient Owner, ItemPostDto Post)> FoundPostAsync()
    {
        var (finder, _) = await factory.SignUpAsync();
        var (owner, _) = await factory.SignUpAsync();
        return (finder, owner, await finder.CreatePostAsync("Found wallet", type: PostType.Found));
    }

    [Fact]
    public async Task Claim_ReachesTheFinderAsAnUnreadChatMessage()
    {
        var (finder, owner, post) = await FoundPostAsync();

        var claim = await (await ClaimAsync(owner, post.Id, reward: 40)).ReadAsync<ClaimDto>();

        var chat = Assert.Single((await finder.GetFromJsonAsync<List<ChatDto>>("/api/chats"))!);
        Assert.Equal(claim.ChatId, chat.Id);
        Assert.Equal(Details, chat.LastMessage);
        Assert.Equal(1, chat.UnreadCount);
        Assert.Equal(claim.Id, chat.Claim!.Id);
        Assert.Equal(40, chat.Claim.Reward);
        Assert.Equal(ClaimStatus.Pending, chat.Claim.Status);
    }

    [Fact]
    public async Task Claim_IsShownOnlyToTheFinderAndWhoeverMadeIt()
    {
        var (finder, owner, post) = await FoundPostAsync();
        var (stranger, _) = await factory.SignUpAsync();
        await (await ClaimAsync(owner, post.Id)).ReadAsync<ClaimDto>();

        Assert.Equal(Details, Assert.Single(await GetClaimsAsync(finder, post.Id)).Details);
        Assert.Single(await GetClaimsAsync(owner, post.Id));
        Assert.Empty(await GetClaimsAsync(stranger, post.Id));
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await factory.CreateClient().GetAsync($"/api/itemposts/{post.Id}/claims")).StatusCode);
    }

    [Fact]
    public async Task Claim_CanBeMadeOnlyOncePerPerson_SoNobodyCanKeepGuessing()
    {
        var (finder, owner, post) = await FoundPostAsync();
        var claim = await (await ClaimAsync(owner, post.Id)).ReadAsync<ClaimDto>();
        (await AnswerAsync(finder, claim.Id, ClaimStatus.Declined)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.BadRequest, (await ClaimAsync(owner, post.Id, "Another guess, it is red")).StatusCode);
        Assert.Single(await GetClaimsAsync(finder, post.Id));
    }

    [Fact]
    public async Task Claim_IsOnlyForOpenFoundPostsOfOtherPeople()
    {
        var (finder, owner, post) = await FoundPostAsync();
        var lostPost = await finder.CreatePostAsync("Lost wallet");

        Assert.Equal(HttpStatusCode.BadRequest, (await ClaimAsync(finder, post.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await ClaimAsync(owner, lostPost.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await ClaimAsync(owner, Guid.NewGuid())).StatusCode);

        await finder.SetStatusAsync(post, PostStatus.Closed);
        Assert.Equal(HttpStatusCode.BadRequest, (await ClaimAsync(owner, post.Id)).StatusCode);
    }

    [Theory]
    [InlineData("", null)]
    [InlineData("mine", null)]
    [InlineData(Details, 0)]
    [InlineData(Details, 100001)]
    public async Task Claim_WithoutADescriptionOrWithAWrongReward_IsRejected(string details, int? reward)
    {
        var (_, owner, post) = await FoundPostAsync();

        Assert.Equal(HttpStatusCode.BadRequest, (await ClaimAsync(owner, post.Id, details, reward)).StatusCode);
    }

    [Fact]
    public async Task OnlyTheFinder_CanAnswer()
    {
        var (finder, owner, post) = await FoundPostAsync();
        var claim = await (await ClaimAsync(owner, post.Id)).ReadAsync<ClaimDto>();

        Assert.Equal(HttpStatusCode.Forbidden, (await AnswerAsync(owner, claim.Id, ClaimStatus.Accepted)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await AnswerAsync(finder, claim.Id, ClaimStatus.Pending)).StatusCode);
        var accepted = await (await AnswerAsync(finder, claim.Id, ClaimStatus.Accepted)).ReadAsync<ClaimDto>();

        Assert.Equal(ClaimStatus.Accepted, accepted.Status);
        Assert.Equal(ClaimStatus.Accepted, Assert.Single(await GetClaimsAsync(owner, post.Id)).Status);
    }

    [Fact]
    public async Task OnlyOneClaim_CanBeAcceptedAtATime()
    {
        var (finder, first, post) = await FoundPostAsync();
        var (second, _) = await factory.SignUpAsync();
        var firstClaim = await (await ClaimAsync(first, post.Id)).ReadAsync<ClaimDto>();
        var secondClaim = await (await ClaimAsync(second, post.Id)).ReadAsync<ClaimDto>();
        (await AnswerAsync(finder, firstClaim.Id, ClaimStatus.Accepted)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await AnswerAsync(finder, secondClaim.Id, ClaimStatus.Accepted)).StatusCode);

        (await AnswerAsync(finder, firstClaim.Id, ClaimStatus.Declined)).EnsureSuccessStatusCode();
        (await AnswerAsync(finder, secondClaim.Id, ClaimStatus.Accepted)).EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task Answer_ReachesAnOpenChatRightAway()
    {
        var (finder, _) = await factory.SignUpAsync();
        var (owner, ownerAuth) = await factory.SignUpAsync();
        var post = await finder.CreatePostAsync("Found wallet", type: PostType.Found);
        var claim = await (await ClaimAsync(owner, post.Id)).ReadAsync<ClaimDto>();
        await using var hub = await factory.ConnectToChatAsync(ownerAuth);
        var received = new TaskCompletionSource<ClaimDto>();
        hub.On<ClaimDto>("ClaimChanged", received.SetResult);
        await hub.InvokeAsync("JoinChat", claim.ChatId);

        (await AnswerAsync(finder, claim.Id, ClaimStatus.Accepted)).EnsureSuccessStatusCode();

        Assert.Equal(ClaimStatus.Accepted, (await received.Task.WaitAsync(TimeSpan.FromSeconds(10))).Status);
    }

    [Fact]
    public async Task DeletingThePost_DeletesItsClaims()
    {
        var (finder, owner, post) = await FoundPostAsync();
        await (await ClaimAsync(owner, post.Id)).ReadAsync<ClaimDto>();

        Assert.True((await finder.DeleteAsync($"/api/itemposts/{post.Id}")).IsSuccessStatusCode);
    }
}
