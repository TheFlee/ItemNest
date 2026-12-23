namespace ItemNest.Application.Interfaces;

public interface IEmailSender
{
    /// <summary>False when no mail server is set, so nothing can be sent.</summary>
    bool IsConfigured { get; }

    Task SendAsync(string to, string subject, string body);
}
