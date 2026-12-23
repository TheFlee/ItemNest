using Amazon.S3;
using Amazon.S3.Model;
using ItemNest.Application.Configurations;
using ItemNest.Application.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ItemNest.Infrastructure.Services;

/// <summary>Stores images in Cloudflare R2, or under wwwroot when no R2 credentials are configured.</summary>
public class ImageStorage : IImageStorage
{
    private readonly IAmazonS3 _s3Client;
    private readonly AwsSettings _awsSettings;
    private readonly IWebHostEnvironment _env;

    private bool UseLocalStorage => string.IsNullOrEmpty(_awsSettings.AccessKeyId);

    public ImageStorage(IAmazonS3 s3Client, IOptions<AwsSettings> awsSettings, IWebHostEnvironment env)
    {
        _s3Client = s3Client;
        _awsSettings = awsSettings.Value;
        _env = env;
    }

    public async Task<string> SaveAsync(
        string key, Stream content, string contentType, CancellationToken cancellationToken = default)
    {
        if (UseLocalStorage)
        {
            var localPath = GetLocalPath(key);
            Directory.CreateDirectory(Path.GetDirectoryName(localPath)!);

            await using var fileStream = File.Create(localPath);
            await content.CopyToAsync(fileStream, cancellationToken);

            return $"/{key}";
        }

        await _s3Client.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _awsSettings.BucketName,
            Key = key,
            InputStream = content,
            ContentType = contentType,
            AutoCloseStream = false,
            DisablePayloadSigning = true,
        }, cancellationToken);

        return $"{_awsSettings.PublicUrl}/{key}";
    }

    public async Task DeleteAsync(string key, CancellationToken cancellationToken = default)
    {
        if (UseLocalStorage)
        {
            // File.Delete does nothing when the file is missing, but throws when its folder is.
            var localPath = GetLocalPath(key);
            if (File.Exists(localPath))
                File.Delete(localPath);
            return;
        }

        await _s3Client.DeleteObjectAsync(
            new DeleteObjectRequest { BucketName = _awsSettings.BucketName, Key = key },
            cancellationToken);
    }

    private string GetLocalPath(string key) =>
        Path.Combine(_env.WebRootPath, key.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
}

public static class ImageStorageExtensions
{
    /// <summary>For images whose records are already gone, so a failure is only logged.</summary>
    public static async Task DeleteAllAsync(this IImageStorage storage, IEnumerable<string> keys, ILogger logger)
    {
        foreach (var key in keys)
        {
            try
            {
                await storage.DeleteAsync(key);
            }
            catch (Exception exception)
            {
                logger.LogError(exception, "Could not delete stored image {Key}", key);
            }
        }
    }
}
