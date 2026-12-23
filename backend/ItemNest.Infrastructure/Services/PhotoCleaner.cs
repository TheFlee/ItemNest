using ImageMagick;

namespace ItemNest.Infrastructure.Services;

/// <summary>
/// Rebuilds uploaded photos from their pixels alone. Phones write the place, time and device into the
/// file, and posts are public.
/// </summary>
public static class PhotoCleaner
{
    private const string UnreadableMessage = "The photo could not be read. Upload a JPEG, PNG or WebP photo.";
    private const uint MaxMegapixels = 64;

    // A decoded photo can take up to 256 MB, whatever the size of the file.
    private static readonly SemaphoreSlim Slots = new(2);

    public static async Task<CleanPhoto> CleanAsync(Stream upload, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        await upload.CopyToAsync(buffer, cancellationToken);
        var original = buffer.ToArray();

        await Slots.WaitAsync(cancellationToken);
        try
        {
            return await Task.Run(() => Clean(original), cancellationToken);
        }
        finally
        {
            Slots.Release();
        }
    }

    private static CleanPhoto Clean(byte[] original)
    {
        // The library reads over 100 formats, some of them scripts, so it is told which one to expect.
        var (format, extension, contentType) = DetectFormat(original);
        var settings = new MagickReadSettings { Format = format };

        try
        {
            var info = new MagickImageInfo(original, settings);
            if ((ulong)info.Width * info.Height > MaxMegapixels * 1_000_000UL)
                throw new ArgumentException($"A photo can have at most {MaxMegapixels} megapixels.");

            using var image = new MagickImage(original, settings);
            image.AutoOrient();
            // Without its colour profile a photo would look different, so the colours are converted first.
            image.TransformColorSpace(ColorProfiles.SRGB);
            image.Strip();

            // JPEG keeps the quality it came with. WebP does not record one and would drop to 75.
            if (format == MagickFormat.WebP)
                image.Quality = 90;

            return new CleanPhoto(image.ToByteArray(format), extension, contentType);
        }
        catch (MagickException)
        {
            throw new ArgumentException(UnreadableMessage);
        }
    }

    private static (MagickFormat Format, string Extension, string ContentType) DetectFormat(ReadOnlySpan<byte> file)
    {
        if (file.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
            return (MagickFormat.Jpeg, ".jpg", "image/jpeg");

        if (file.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
            return (MagickFormat.Png, ".png", "image/png");

        if (file.Length > 12 && file.StartsWith("RIFF"u8) && file[8..].StartsWith("WEBP"u8))
            return (MagickFormat.WebP, ".webp", "image/webp");

        throw new ArgumentException(UnreadableMessage);
    }
}

public record CleanPhoto(byte[] Content, string Extension, string ContentType);
