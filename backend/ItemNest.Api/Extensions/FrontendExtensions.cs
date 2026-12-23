using System.Text;
using System.Text.Encodings.Web;
using System.Text.Unicode;
using ItemNest.Application.Configurations;
using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using ItemNest.Domain.Enums;
using Microsoft.Extensions.Options;

namespace ItemNest.Api.Extensions;

/// <summary>
/// Serves the built frontend for every address the API does not handle. Chat apps do not run the page's
/// scripts, so the text and photo they show for a shared link must already be in the HTML.
/// </summary>
public static class FrontendExtensions
{
    private const string TitleTag = "<title>ItemNest</title>";
    private const int MaxDescriptionLength = 200;

    // Keeps Azerbaijani letters readable; characters that are special in HTML are still encoded.
    private static readonly HtmlEncoder Encoder = HtmlEncoder.Create(UnicodeRanges.All);

    public static void MapFrontend(this WebApplication app)
    {
        app.MapFallback("/{lang:regex(^(en|az)$)}/posts/{slug}", ServePostAsync).WithMetadata(PageVisits);
        app.MapFallback(ServePageAsync).WithMetadata(PageVisits);
    }

    private static HttpMethodMetadata PageVisits => new([HttpMethods.Get, HttpMethods.Head]);

    private static async Task<IResult> ServePostAsync(
        HttpContext context, string lang, string slug, IItemPostService posts, IOptions<AppSettings> settings)
    {
        ItemPostDto post;
        try
        {
            post = await posts.GetBySlugAsync(slug);
        }
        catch (KeyNotFoundException)
        {
            return await ServePageAsync(context, settings);
        }

        var publicUrl = settings.Value.PublicUrl;
        var photo = post.PrimaryImageUrl switch
        {
            "" => null,
            ['/', ..] => publicUrl + post.PrimaryImageUrl,
            _ => post.PrimaryImageUrl
        };

        return await RenderAsync(context, lang, $"{post.Title} | ItemNest", post.Title, Describe(post, lang),
            photo, $"{publicUrl}/{lang}/posts/{post.Slug}");
    }

    private static Task<IResult> ServePageAsync(HttpContext context, IOptions<AppSettings> settings)
    {
        var lang = context.Request.Path.StartsWithSegments("/az") ? "az" : "en";
        var description = lang == "az"
            ? "İtirdiyiniz və ya tapdığınız əşyanı paylaşın, sahibinə və ya tapana birbaşa yazın."
            : "Post what you lost or found, and message the owner or finder directly.";
        var publicUrl = settings.Value.PublicUrl;

        return RenderAsync(context, lang, "ItemNest", "ItemNest", description,
            $"{publicUrl}/old-city.webp", $"{publicUrl}/{lang}");
    }

    private static string Describe(ItemPostDto post, string lang)
    {
        var (lost, found, reward) = lang == "az" ? ("İtirilib", "Tapılıb", "Mükafat") : ("Lost", "Found", "Reward");
        var text = new StringBuilder($"{(post.Type == PostType.Lost ? lost : found)}, {post.Location}. ");

        if (post is { Reward: not null, Status: PostStatus.Open })
            text.Append($"{reward} {post.Reward} ₼. ");

        text.Append(post.Description.ReplaceLineEndings(" "));

        return text.Length <= MaxDescriptionLength ? text.ToString() : $"{text.ToString(0, MaxDescriptionLength)}…";
    }

    private static async Task<IResult> RenderAsync(
        HttpContext context, string lang, string pageTitle, string title, string description, string? photo, string url)
    {
        var environment = context.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var file = environment.WebRootFileProvider.GetFileInfo("index.html");
        if (!file.Exists)
            return Results.NotFound();

        using var reader = new StreamReader(file.CreateReadStream());
        var html = await reader.ReadToEndAsync();

        var tags = new StringBuilder($"<title>{Encoder.Encode(pageTitle)}</title>");
        AddTag("property", "og:site_name", "ItemNest");
        AddTag("property", "og:type", "website");
        AddTag("property", "og:title", title);
        AddTag("property", "og:description", description);
        AddTag("property", "og:url", url);
        if (photo is not null)
        {
            AddTag("property", "og:image", photo);
            AddTag("name", "twitter:card", "summary_large_image");
        }

        // Without this, browsers may keep showing the previous version for days after a deploy.
        context.Response.Headers.CacheControl = "no-cache";

        return Results.Content(
            html.Replace(TitleTag, tags.ToString()).Replace("<html lang=\"en\">", $"<html lang=\"{lang}\">"),
            "text/html", Encoding.UTF8);

        void AddTag(string attribute, string name, string content) =>
            tags.Append($"\n    <meta {attribute}=\"{name}\" content=\"{Encoder.Encode(content)}\">");
    }
}
