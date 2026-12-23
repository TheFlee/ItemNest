using System.Net;
using System.Net.Mail;
using ItemNest.Application.Configurations;
using ItemNest.Application.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ItemNest.Infrastructure.Services;

/// <summary>Sends plain text email over SMTP. In development without a mail server, writes it to the log.</summary>
public class EmailSender(
    IOptions<EmailSettings> options, IHostEnvironment environment, ILogger<EmailSender> logger) : IEmailSender
{
    private readonly EmailSettings _settings = options.Value;

    private bool HasServer => !string.IsNullOrWhiteSpace(_settings.Host) && !string.IsNullOrWhiteSpace(_settings.From);

    public bool IsConfigured => HasServer || environment.IsDevelopment();

    public async Task SendAsync(string to, string subject, string body)
    {
        if (!HasServer)
        {
            // The body can hold a password reset link, so it must never reach a production log.
            if (!environment.IsDevelopment())
                throw new InvalidOperationException("Email is not set up on this server.");

            logger.LogInformation("Email to {To}: {Subject}\n{Body}", to, subject, body);
            return;
        }

        using var client = new SmtpClient(_settings.Host, _settings.Port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(_settings.Username, _settings.Password)
        };
        using var message = new MailMessage(new MailAddress(_settings.From, "ItemNest"), new MailAddress(to))
        {
            Subject = subject,
            Body = body
        };
        await client.SendMailAsync(message);
    }
}
