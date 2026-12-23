using System.Text.RegularExpressions;
using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Data;

namespace ItemNest.Infrastructure.Services;

/// <summary>Scores how likely a lost and a found post of the same category are about the same item, 0 to 100.</summary>
public static partial class PostMatcher
{
    /// <summary>Weaker pairs are not shown.</summary>
    public const int MinimumScore = 45;

    private const int CategoryPoints = 15;
    private const int WordPoints = 35;
    private const int ColorPoints = 20;
    private const int PlacePoints = 20;
    private const int DatePoints = 10;

    // Written without Azerbaijani letters, as SearchText.Simplify returns them.
    private static readonly HashSet<string> FillerWords =
    [
        "lost", "found", "missing", "the", "and", "with", "from", "for", "of", "in", "on", "at", "my", "an",
        "itirilib", "tapilib", "itmis", "tapilmis", "itirmisem", "tapmisam", "itib", "ve", "ile", "bir", "olan"
    ];

    private static readonly HashSet<string> CommonPlaceWords =
    [
        "metro", "metrosu", "station", "stansiyasi", "stansiya", "mall", "park", "parki", "street", "str", "avenue",
        "kucesi", "kuce", "prospekti", "prospekt", "rayonu", "baku", "baki", "near", "yaxinligi", "the", "at", "in"
    ];

    private static readonly (ItemColor, ItemColor)[] SimilarColors =
    [
        (ItemColor.Gold, ItemColor.Yellow),
        (ItemColor.Silver, ItemColor.Gray)
    ];

    /// <summary>Open posts by other people that are worth scoring against this one.</summary>
    public static IQueryable<ItemPost> PossibleMatchesFor(this IQueryable<ItemPost> posts, ItemPost post)
    {
        var oppositeType = post.Type == PostType.Lost ? PostType.Found : PostType.Lost;
        var minDate = post.EventDate.Date.AddDays(-30);
        var maxDate = post.EventDate.Date.AddDays(30);

        return posts
            .Where(x => x.UserId != post.UserId)
            .Where(x => x.Type == oppositeType)
            .Where(x => x.CategoryId == post.CategoryId)
            .Where(x => x.EventDate >= minDate && x.EventDate <= maxDate)
            .Where(x => x.Status == PostStatus.Open);
    }

    /// <summary>Takes one lost and one found post, in either order.</summary>
    public static int Score(ItemPost first, ItemPost second)
    {
        var (lost, found) = first.Type == PostType.Lost ? (first, second) : (second, first);
        var score = CategoryPoints
            + WordPoints * WordSimilarity(lost, found)
            + ColorPoints * ColorSimilarity(lost.Color, found.Color)
            + PlacePoints * PlaceSimilarity(lost, found)
            + DatePoints * DateSimilarity((found.EventDate.Date - lost.EventDate.Date).Days);

        return (int)Math.Round(score);
    }

    /// <summary>How much of each title appears in the other post, on average.</summary>
    private static double WordSimilarity(ItemPost first, ItemPost second) =>
        (TitleCoverage(first, second) + TitleCoverage(second, first)) / 2;

    private static double TitleCoverage(ItemPost post, ItemPost other)
    {
        var title = Words(post.Title, FillerWords);
        var otherWords = Words($"{other.Title} {other.Description}", FillerWords);

        return title.Length == 0 ? 0 : title.Count(word => ContainsWord(otherWords, word)) / (double)title.Length;
    }

    private static double ColorSimilarity(ItemColor lost, ItemColor found)
    {
        if (lost == ItemColor.Unknown || found == ItemColor.Unknown)
            return 0.5;
        if (lost == found)
            return 1;
        return SimilarColors.Contains((lost, found)) || SimilarColors.Contains((found, lost)) ? 0.5 : 0;
    }

    /// <summary>Marked points say more than names; without two of them the names decide.</summary>
    private static double PlaceSimilarity(ItemPost lost, ItemPost found)
    {
        if (DistanceInKilometers(lost, found) is not { } distance)
            return IsSamePlace(lost.Location, found.Location) ? 1 : 0;

        return distance switch
        {
            <= 1 => 1,
            <= 3 => 0.5,
            _ => 0
        };
    }

    /// <summary>Treats the ground as flat, which is exact enough within one city.</summary>
    private static double? DistanceInKilometers(ItemPost first, ItemPost second)
    {
        const double kilometersPerDegree = 111.2;

        if (first is not { Latitude: { } latitude, Longitude: { } longitude }
            || second is not { Latitude: { } otherLatitude, Longitude: { } otherLongitude })
            return null;

        var north = (otherLatitude - latitude) * kilometersPerDegree;
        var east = (otherLongitude - longitude) * kilometersPerDegree * Math.Cos(double.DegreesToRadians(latitude));
        return Math.Sqrt(north * north + east * east);
    }

    /// <summary>"28 May metro" and "28 May, Baku" are the same place; two metro stations are not.</summary>
    private static bool IsSamePlace(string lost, string found)
    {
        var (first, second) = (Words(lost, CommonPlaceWords), Words(found, CommonPlaceWords));

        // Only common words, such as "Baku": the same place only if both say exactly that.
        if (first.Length == 0 || second.Length == 0)
            return Words(lost, []).ToHashSet().SetEquals(Words(found, []));

        var (shorter, longer) = first.Length <= second.Length ? (first, second) : (second, first);
        return shorter.All(word => ContainsWord(longer, word));
    }

    /// <summary>People may notice a loss a few days late, but rarely more.</summary>
    private static double DateSimilarity(int daysUntilFound) => daysUntilFound switch
    {
        >= -3 and <= 3 => 1,
        > 3 and <= 14 => 0.5,
        _ => 0
    };

    private static string[] Words(string text, HashSet<string> ignored) =>
        WordPattern().Matches(SearchText.Simplify(text))
            .Select(match => match.Value)
            .Where(word => !ignored.Contains(word) && (word.Length > 1 || char.IsDigit(word[0])))
            .Distinct()
            .ToArray();

    private static bool ContainsWord(string[] words, string word) => words.Any(other => IsSameWord(word, other));

    /// <summary>Accepts endings, such as "key" and "keys" or "açar" and "açarları".</summary>
    private static bool IsSameWord(string first, string second)
    {
        var (shorter, longer) = first.Length <= second.Length ? (first, second) : (second, first);

        if (shorter == longer)
            return true;
        if (char.IsDigit(shorter[^1]) || !longer.StartsWith(shorter, StringComparison.Ordinal))
            return false;
        return longer == shorter + "s" || (shorter.Length >= 4 && longer.Length - shorter.Length <= 4);
    }

    [GeneratedRegex(@"[\p{L}\p{N}]+")]
    private static partial Regex WordPattern();
}
