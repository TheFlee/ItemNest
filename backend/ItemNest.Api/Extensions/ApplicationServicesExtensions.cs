using Amazon.S3;
using FluentValidation;
using FluentValidation.AspNetCore;
using ItemNest.Application.Configurations;
using ItemNest.Application.Interfaces;
using ItemNest.Application.Validators;
using ItemNest.Infrastructure.Seed;
using ItemNest.Infrastructure.Services;

namespace ItemNest.Api.Extensions;

public static class ApplicationServicesExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddSingleton<IGoogleTokenValidator, GoogleTokenValidator>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddMemoryCache();
        services.AddSingleton<IEmailSender, EmailSender>();
        services.AddScoped<IPasswordResetService, PasswordResetService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<IItemPostService, ItemPostService>();
        services.AddScoped<IImageStorage, ImageStorage>();
        services.AddScoped<IItemImageService, ItemImageService>();
        services.AddScoped<IFavoriteService, FavoriteService>();
        services.AddScoped<IReportService, ReportService>();
        services.AddScoped<IChatService, ChatService>();
        services.AddScoped<IClaimService, ClaimService>();
        services.AddScoped<IMatchAlertService, MatchAlertService>();
        services.AddHostedService<ChatCleanupService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<TestDataSeeder>();
        services.AddScoped<AdminUserSeeder>();

        services.AddFluentValidationAutoValidation();
        services.AddValidatorsFromAssemblyContaining<RegisterDtoValidator>();

        services.Configure<AppSettings>(configuration.GetSection(AppSettings.SectionName));
        services.Configure<EmailSettings>(configuration.GetSection(EmailSettings.SectionName));
        services.Configure<AdminSeedSettings>(configuration.GetSection(AdminSeedSettings.SectionName));
        services.Configure<GoogleAuthSettings>(configuration.GetSection(GoogleAuthSettings.SectionName));
        services.Configure<AwsSettings>(configuration.GetSection(AwsSettings.SectionName));

        var awsSection = configuration.GetSection(AwsSettings.SectionName);
        services.AddSingleton<IAmazonS3>(_ =>
        {
            var accountId = awsSection["AccountId"];
            if (string.IsNullOrEmpty(accountId))
                return new AmazonS3Client(new AmazonS3Config { RegionEndpoint = Amazon.RegionEndpoint.USEast1 });

            return new AmazonS3Client(
                awsSection["AccessKeyId"],
                awsSection["SecretAccessKey"],
                new AmazonS3Config
                {
                    ServiceURL = $"https://{accountId}.r2.cloudflarestorage.com",
                    ForcePathStyle = true,
                });
        });

        return services;
    }
}
