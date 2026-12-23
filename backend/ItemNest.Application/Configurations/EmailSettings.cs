namespace ItemNest.Application.Configurations;

/// <summary>Any mail service that accepts SMTP with STARTTLS works.</summary>
public class EmailSettings
{
    public const string SectionName = "Email";

    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;

    /// <summary>The sender's address, which the mail service must allow.</summary>
    public string From { get; set; } = string.Empty;
}
