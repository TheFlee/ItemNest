using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ItemNest.Api.Extensions;

public static class RateLimitingExtensions
{
    public const string AuthPolicy = "auth";

    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        var requestsPerMinute = configuration.GetValue("RateLimiting:AuthRequestsPerMinute", 20);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
                await context.HttpContext.Response.WriteAsJsonAsync(new ProblemDetails
                {
                    Title = "Too many requests",
                    Status = StatusCodes.Status429TooManyRequests,
                    Detail = "Too many attempts. Please wait a minute and try again."
                }, cancellationToken);

            options.AddPolicy(AuthPolicy, context => RateLimitPartition.GetFixedWindowLimiter(
                GetClientAddress(context),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = requestsPerMinute,
                    Window = TimeSpan.FromMinutes(1)
                }));
        });

        return services;
    }

    // Production sits behind Cloudflare and a reverse proxy, so the connection address is the proxy's.
    // The header can be forged by anyone who reaches the server directly; account lockout covers that case.
    private static string GetClientAddress(HttpContext context)
    {
        var cloudflareAddress = context.Request.Headers["CF-Connecting-IP"].ToString();
        return string.IsNullOrEmpty(cloudflareAddress)
            ? context.Connection.RemoteIpAddress?.ToString() ?? "unknown"
            : cloudflareAddress;
    }
}
