using System.Net;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.SignalR.Client;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class ChatTests(ApiFactory factory)
{
    private async Task<HubConnection> ConnectAsync(AuthResponseDto auth)
    {
        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, "/hubs/chat"), options =>
            {
                options.AccessTokenProvider = () => Task.FromResult<string?>(auth.Token);
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.Transports = Microsoft.AspNetCore.Http.Connections.HttpTransportType.LongPolling;
            })
            .Build();
        await connection.StartAsync();
        return connection;
    }

    [Fact]
    public async Task Message_ReachesOtherParticipantAndHistory()
    {
        var (owner, ownerAuth) = await factory.SignUpAsync();
        var (finder, finderAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var chat = await (await finder.PostAsJsonAsync("/api/chats", new { itemPostId = post.Id })).ReadAsync<ChatDto>();
        await using var ownerHub = await ConnectAsync(ownerAuth);
        await using var finderHub = await ConnectAsync(finderAuth);
        var received = new TaskCompletionSource<ChatMessageDto>();
        ownerHub.On<ChatMessageDto>("ReceiveMessage", received.SetResult);
        await ownerHub.InvokeAsync("JoinChat", chat.Id);
        await finderHub.InvokeAsync("JoinChat", chat.Id);

        await finderHub.InvokeAsync("SendMessage", chat.Id, "I found it");

        var message = await received.Task.WaitAsync(TimeSpan.FromSeconds(10));
        Assert.Equal("I found it", message.Content);
        Assert.Equal("Test User", message.SenderFullName);
        var history = await (await owner.GetAsync($"/api/chats/{chat.Id}/messages"))
            .ReadAsync<PagedResponseDto<ChatMessageDto>>();
        Assert.Equal(message.Id, Assert.Single(history.Items).Id);
    }

    [Fact]
    public async Task Outsider_CannotReadOrJoinChat()
    {
        var (owner, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var (outsider, outsiderAuth) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var chat = await (await finder.PostAsJsonAsync("/api/chats", new { itemPostId = post.Id })).ReadAsync<ChatDto>();
        await using var hub = await ConnectAsync(outsiderAuth);

        Assert.Equal(HttpStatusCode.Forbidden, (await outsider.GetAsync($"/api/chats/{chat.Id}/messages")).StatusCode);
        await Assert.ThrowsAsync<HubException>(() => hub.InvokeAsync("JoinChat", chat.Id));
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=0")]
    [InlineData("pageSize=100000")]
    public async Task Messages_WithInvalidPaging_AreRejected(string query)
    {
        var (owner, _) = await factory.SignUpAsync();
        var (finder, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var chat = await (await finder.PostAsJsonAsync("/api/chats", new { itemPostId = post.Id })).ReadAsync<ChatDto>();

        var response = await finder.GetAsync($"/api/chats/{chat.Id}/messages?{query}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
