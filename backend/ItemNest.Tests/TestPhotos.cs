using System.Net.Http.Headers;
using System.Text;
using ImageMagick;

namespace ItemNest.Tests;

/// <summary>Small photos, red on the left and blue on the right.</summary>
public static class TestPhotos
{
    public const string HiddenText = "Secret Phone 9";

    public static byte[] Create(MagickFormat format)
    {
        using var image = Draw();
        return image.ToByteArray(format);
    }

    /// <summary>A photo like one from a phone: with the place, the camera and an editor's notes inside.</summary>
    public static byte[] WithHiddenData(MagickFormat format, Orientation orientation = Orientation.TopLeft)
    {
        using var image = Draw();
        var exif = new ExifProfile();
        exif.SetValue(ExifTag.Model, HiddenText);
        exif.SetValue(ExifTag.Orientation, (ushort)orientation);
        exif.SetValue(ExifTag.GPSLatitudeRef, "N");
        exif.SetValue(ExifTag.GPSLatitude, [new Rational(40), new Rational(22), new Rational(12)]);
        exif.SetValue(ExifTag.GPSLongitudeRef, "E");
        exif.SetValue(ExifTag.GPSLongitude, [new Rational(49), new Rational(50), new Rational(24)]);
        image.SetProfile(exif);
        image.SetProfile(new XmpProfile(Encoding.UTF8.GetBytes(
            $"<x:xmpmeta xmlns:x=\"adobe:ns:meta/\"><note>{HiddenText}</note></x:xmpmeta>")));
        image.Comment = HiddenText;
        image.Orientation = orientation;
        return image.ToByteArray(format);
    }

    public static MultipartFormDataContent Form(byte[] photo, string contentType, string fileName)
    {
        var file = new ByteArrayContent(photo);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return new MultipartFormDataContent { { file, "File", fileName } };
    }

    private static MagickImage Draw()
    {
        var image = new MagickImage(MagickColors.Red, 60, 40);
        using var right = new MagickImage(MagickColors.Blue, 30, 40);
        image.Composite(right, 30, 0, CompositeOperator.Over);
        return image;
    }
}
