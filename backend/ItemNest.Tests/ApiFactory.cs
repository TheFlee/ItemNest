using System.Collections.Concurrent;
using ItemNest.Application.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace ItemNest.Tests;

/// <summary>Runs the real API against a real PostgreSQL container, with local file storage.</summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@itemnest.test";
    public const string AdminPassword = "admin-test-password";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public const string PublicUrl = "https://itemnest.test";

    public FakeEmailSender Emails { get; } = new();

    public string WebRoot { get; } = Directory.CreateTempSubdirectory("itemnest-tests-").FullName;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseWebRoot(WebRoot);
        builder.UseSetting("ConnectionStrings:DefaultConnection", _postgres.GetConnectionString());
        builder.UseSetting("App:PublicUrl", PublicUrl);
        builder.UseSetting("Database:ApplyMigrations", "true");
        builder.UseSetting("Jwt:Key", "integration-test-signing-key-32-characters-min");
        builder.UseSetting("Jwt:Issuer", "tests");
        builder.UseSetting("Jwt:Audience", "tests");
        builder.UseSetting("Jwt:ExpiryMinutes", "60");
        builder.UseSetting("AdminSeed:Email", AdminEmail);
        builder.UseSetting("AdminSeed:Password", AdminPassword);
        builder.UseSetting("AdminSeed:FullName", "Test Admin");
        builder.UseSetting("GoogleAuth:ClientId", "test-client");
        builder.UseSetting("RateLimiting:AuthRequestsPerMinute", "100000");

        builder.ConfigureTestServices(services =>
        {
            services.AddSingleton<IGoogleTokenValidator, FakeGoogleTokenValidator>();
            services.AddSingleton<IEmailSender>(Emails);
        });
    }

    public Task InitializeAsync() => _postgres.StartAsync();

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
        Directory.Delete(WebRoot, recursive: true);
    }

    /// <summary>Google signs real tokens, so tests use the email address itself as the token.</summary>
    private sealed class FakeGoogleTokenValidator : IGoogleTokenValidator
    {
        public Task<GoogleUserInfo> ValidateAsync(string idToken, string clientId) =>
            Task.FromResult(new GoogleUserInfo(idToken, EmailVerified: true, "Google User"));
    }
}

/// <summary>Keeps emails instead of sending them.</summary>
public class FakeEmailSender : IEmailSender
{
    private readonly ConcurrentQueue<(string To, string Subject, string Body)> _sent = new();

    public bool IsConfigured => true;

    public Task SendAsync(string to, string subject, string body)
    {
        _sent.Enqueue((to, subject, body));
        return Task.CompletedTask;
    }

    public List<(string To, string Subject, string Body)> SentTo(string address) =>
        _sent.Where(x => x.To == address).ToList();
}

[CollectionDefinition(nameof(ApiCollection))]
public class ApiCollection : ICollectionFixture<ApiFactory>;
