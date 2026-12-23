using System.Net.Http.Headers;
using System.Net.Http.Json;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;
using Microsoft.AspNetCore.SignalR.Client;

namespace ItemNest.Tests;

public static class ApiClientExtensions
{
    public const string Password = "correct-password";

    public static string NewEmail() => $"{Guid.NewGuid():N}@itemnest.test";

    public static async Task<T> ReadAsync<T>(this HttpResponseMessage response)
    {
        Assert.True(response.IsSuccessStatusCode,
            $"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
        return (await response.Content.ReadFromJsonAsync<T>())!;
    }

    public static Task<HttpResponseMessage> LoginAsync(this HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/auth/login", new LoginDto { Email = email, Password = password });

    public static HttpClient WithToken(this HttpClient client, string token)
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    /// <summary>Registers a new user and returns a client signed in as that user.</summary>
    public static async Task<(HttpClient Client, AuthResponseDto Auth)> SignUpAsync(
        this ApiFactory factory, string? email = null)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterDto
        {
            FullName = "Test User",
            Email = email ?? NewEmail(),
            Password = Password
        });
        var auth = await response.ReadAsync<AuthResponseDto>();
        return (client.WithToken(auth.Token), auth);
    }

    public static async Task<HttpClient> SignInAsAdminAsync(this ApiFactory factory)
    {
        var client = factory.CreateClient();
        var auth = await (await client.LoginAsync(ApiFactory.AdminEmail, ApiFactory.AdminPassword))
            .ReadAsync<AuthResponseDto>();
        return client.WithToken(auth.Token);
    }

    public static async Task<ItemPostDto> CreatePostAsync(
        this HttpClient client,
        string title = "Lost phone",
        string location = "Baku",
        PostType type = PostType.Lost,
        DateTimeOffset? eventDate = null,
        int? reward = null)
    {
        var response = await client.PostAsJsonAsync("/api/itemposts", new CreateItemPostDto
        {
            Title = title,
            Description = "Some description",
            Type = type,
            Color = ItemColor.Black,
            Location = location,
            EventDate = eventDate ?? DateTimeOffset.UtcNow,
            CategoryId = 1,
            Reward = reward
        });
        return await response.ReadAsync<ItemPostDto>();
    }

    public static Task<HttpResponseMessage> SetStatusAsync(
        this HttpClient client, ItemPostDto post, PostStatus status, Guid? returnedByUserId = null) =>
        client.PutAsJsonAsync($"/api/itemposts/{post.Id}", new UpdateItemPostDto
        {
            Title = post.Title,
            Description = post.Description,
            Color = post.Color,
            Location = post.Location,
            EventDate = post.EventDate,
            CategoryId = post.CategoryId,
            Reward = post.Reward,
            Status = status,
            ReturnedByUserId = returnedByUserId
        });

    public static async Task<HubConnection> ConnectToChatAsync(this ApiFactory factory, AuthResponseDto auth)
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
}
