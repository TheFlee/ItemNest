using System.Text;

namespace ItemNest.Infrastructure.Data;

/// <summary>
/// Makes search ignore case and Azerbaijani letters, so "canta" finds "Çanta".
/// Queries must apply the same steps to columns: Translate(column, From, To).ToLower().
/// </summary>
public static class SearchText
{
    /// <summary>The final character is a combining dot, which has no counterpart and is removed.</summary>
    public const string From = "ƏəÇçĞğIıİiÖöŞşÜü\u0307";
    public const string To = "eeccggiiiioossuu";

    private static readonly char[] Separators = [' ', '\t', '\r', '\n', ','];

    /// <summary>PostgreSQL's translate function. Only usable inside a database query.</summary>
    public static string Translate(string text, string from, string to) =>
        throw new NotSupportedException("Only for use in database queries.");

    public static string[] Words(string text) =>
        Simplify(text).Split(Separators, StringSplitOptions.RemoveEmptyEntries).Distinct().ToArray();

    internal static string Simplify(string text)
    {
        var result = new StringBuilder(text.Length);
        foreach (var character in text)
        {
            var index = From.IndexOf(character);
            if (index < 0)
                result.Append(character);
            else if (index < To.Length)
                result.Append(To[index]);
        }
        return result.ToString().ToLowerInvariant();
    }
}
