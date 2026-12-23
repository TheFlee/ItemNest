using System.Net;
using System.Text;
using System.Text.Json;
using ImageMagick;
using ItemNest.Application.DTOs;

namespace ItemNest.Tests;

[Collection(nameof(ApiCollection))]
public class ItemImageTests(ApiFactory factory)
{
    [Theory]
    [InlineData(MagickFormat.Jpeg, "image/jpeg", "photo.jpg")]
    [InlineData(MagickFormat.Png, "image/png", "photo.png")]
    [InlineData(MagickFormat.WebP, "image/webp", "photo.webp")]
    public async Task Upload_RemovesHiddenDataFromThePhoto(MagickFormat format, string contentType, string fileName)
    {
        var original = TestPhotos.WithHiddenData(format);
        using (var before = new MagickImage(original))
            Assert.NotNull(before.GetExifProfile()?.GetValue(ExifTag.GPSLatitude));

        var (response, stored) = await UploadAsync(original, contentType, fileName);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var after = new MagickImage(stored!);
        Assert.Equal(format, after.Format);
        Assert.Empty(after.ProfileNames);
        Assert.DoesNotContain(TestPhotos.HiddenText, Encoding.Latin1.GetString(stored!));
    }

    [Fact]
    public async Task Upload_KeepsAPhotoTakenSidewaysUpright()
    {
        // 60x40 on disk, but marked "turn right": the red left half belongs at the top.
        var original = TestPhotos.WithHiddenData(MagickFormat.Jpeg, Orientation.RightTop);

        var (_, stored) = await UploadAsync(original, "image/jpeg", "photo.jpg");

        using var after = new MagickImage(stored!);
        Assert.Equal((40u, 60u), (after.Width, after.Height));
        using var pixels = after.GetPixels();
        var top = pixels.GetPixel(20, 10).ToColor()!;
        var bottom = pixels.GetPixel(20, 50).ToColor()!;
        Assert.True(top.R > 200 && top.B < 60, $"top is {top}");
        Assert.True(bottom.B > 200 && bottom.R < 60, $"bottom is {bottom}");
    }

    [Fact]
    public async Task Upload_StoresThePhotoAsWhatItReallyIs()
    {
        var (response, stored) = await UploadAsync(
            TestPhotos.Create(MagickFormat.Png), "image/jpeg", "photo.jpg");

        Assert.Contains(".png\"", await response.Content.ReadAsStringAsync());
        using var after = new MagickImage(stored!);
        Assert.Equal(MagickFormat.Png, after.Format);
    }

    [Theory]
    [InlineData("not a photo")]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"9\" height=\"9\"><rect width=\"9\" height=\"9\"/></svg>")]
    [InlineData("\u00FF\u00D8\u00FF\u00E0 starts like a JPEG")]
    public async Task Upload_RejectsFilesThatAreNotPhotos(string content)
    {
        var (response, _) = await UploadAsync(Encoding.Latin1.GetBytes(content), "image/jpeg", "photo.jpg");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("could not be read", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Upload_RejectsASmallFileThatUnpacksIntoAHugePhoto()
    {
        var photo = TestPhotos.Create(MagickFormat.Jpeg);
        // The frame header (FF C0) holds the height and width, two bytes each, after its length and depth.
        var header = photo.AsSpan().IndexOf([(byte)0xFF, (byte)0xC0]);
        photo.AsSpan(header + 5, 4).Fill(0xF0);

        var (response, _) = await UploadAsync(photo, "image/jpeg", "photo.jpg");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("megapixels", await response.Content.ReadAsStringAsync());
    }

    private async Task<(HttpResponseMessage Response, byte[]? Stored)> UploadAsync(
        byte[] photo, string contentType, string fileName)
    {
        var (owner, _) = await factory.SignUpAsync();
        var post = await owner.CreatePostAsync();
        var response = await owner.PostAsync(
            $"/api/itemposts/{post.Id}/images", TestPhotos.Form(photo, contentType, fileName));
        if (!response.IsSuccessStatusCode)
            return (response, null);

        var image = JsonSerializer.Deserialize<ItemImageDto>(
            await response.Content.ReadAsStringAsync(), JsonSerializerOptions.Web)!;
        return (response, await File.ReadAllBytesAsync(
            Path.Combine(factory.WebRoot, image.ImageUrl.TrimStart('/'))));
    }
}
