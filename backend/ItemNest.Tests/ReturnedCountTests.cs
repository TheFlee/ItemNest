using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Tests;

/// <summary>Only a return that another person took part in counts, so nobody can raise their own number alone.</summary>
[Collection(nameof(ApiCollection))]
public class ReturnedCountTests(ApiFactory factory)
{
    private static async Task<int> CountAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<CurrentUserDto>("/api/users/me"))!.ReturnedCount;

    [Fact]
    public async Task LostItem_CreditsWhoeverTheOwnerNames()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (helper, helperAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        (await helper.PostAsJsonAsync("/api/chats", new { itemPostId = post.Id })).EnsureSuccessStatusCode();

        (await owner.SetStatusAsync(post, PostStatus.Returned, helperAuth.UserId)).EnsureSuccessStatusCode();

        Assert.Equal(1, await CountAsync(helper));
        Assert.Equal(0, await CountAsync(owner));
        var helpersPost = await helper.CreatePostAsync();
        var shown = await factory.CreateClient().GetFromJsonAsync<ItemPostDto>($"/api/itemposts/slug/{helpersPost.Slug}");
        Assert.Equal(1, shown!.UserReturnedCount);
    }

    [Fact]
    public async Task LostItem_CannotCreditSomeoneWhoNeverWroteAboutIt()
    {
        var (owner, ownerAuth) = await factory.SignUpAsync();
        var (stranger, strangerAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await owner.SetStatusAsync(post, PostStatus.Returned, strangerAuth.UserId)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await owner.SetStatusAsync(post, PostStatus.Returned, ownerAuth.UserId)).StatusCode);
        Assert.Equal(0, await CountAsync(stranger));
    }

    [Fact]
    public async Task FoundItem_CreditsTheFinderOnlyWhenTheyConfirmedAnOwner()
    {
        var (finder, _) = await factory.SignUpAsync();
        var (owner, _) = await factory.SignUpAsync();
        var unclaimed = await finder.CreatePostAsync(type: PostType.Found);
        var claimed = await finder.CreatePostAsync(type: PostType.Found);
        var claim = await (await owner.PostAsJsonAsync($"/api/itemposts/{claimed.Id}/claims",
            new { details = "A dog photo is inside" })).ReadAsync<ClaimDto>();
        (await finder.PutAsJsonAsync($"/api/claims/{claim.Id}", new { status = ClaimStatus.Accepted }))
            .EnsureSuccessStatusCode();

        (await finder.SetStatusAsync(unclaimed, PostStatus.Returned)).EnsureSuccessStatusCode();
        Assert.Equal(0, await CountAsync(finder));

        (await finder.SetStatusAsync(claimed, PostStatus.Returned)).EnsureSuccessStatusCode();
        Assert.Equal(1, await CountAsync(finder));
    }

    [Fact]
    public async Task EditingAReturnedPost_KeepsTheCredit_AndReopeningItRemovesIt()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (helper, helperAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        (await helper.PostAsJsonAsync("/api/chats", new { itemPostId = post.Id })).EnsureSuccessStatusCode();
        (await owner.SetStatusAsync(post, PostStatus.Returned, helperAuth.UserId)).EnsureSuccessStatusCode();

        (await owner.SetStatusAsync(post, PostStatus.Returned)).EnsureSuccessStatusCode();
        Assert.Equal(1, await CountAsync(helper));

        (await owner.SetStatusAsync(post, PostStatus.Open)).EnsureSuccessStatusCode();
        Assert.Equal(0, await CountAsync(helper));
        (await owner.SetStatusAsync(post, PostStatus.Returned)).EnsureSuccessStatusCode();
        Assert.Equal(0, await CountAsync(helper));
    }
}
