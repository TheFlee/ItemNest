namespace ItemNest.Application.Configurations;

public class AppSettings
{
    public const string SectionName = "App";

    /// <summary>Address people open the site at, without a trailing slash. Links that leave the site need it.</summary>
    public string PublicUrl { get; set; } = "http://localhost:8080";
}
