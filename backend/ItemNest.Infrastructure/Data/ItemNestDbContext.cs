using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ItemNest.Infrastructure.Data;

public class ItemNestDbContext : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>
{
    public ItemNestDbContext(DbContextOptions<ItemNestDbContext> options) : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<ItemPost> ItemPosts => Set<ItemPost>();
    public DbSet<ItemImage> ItemImages => Set<ItemImage>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<ItemClaim> ItemClaims => Set<ItemClaim>();
    public DbSet<UserBlock> UserBlocks => Set<UserBlock>();
    public DbSet<MatchAlert> MatchAlerts => Set<MatchAlert>();
    public DbSet<Chat> Chats => Set<Chat>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.HasDbFunction(() => SearchText.Translate(default!, default!, default!))
            .HasName("translate")
            .IsBuiltIn();

        builder.Entity<AppUser>(entity =>
        {
            entity.Property(x => x.FullName)
                  .IsRequired()
                  .HasMaxLength(100);

            entity.Property(x => x.IsBlocked)
                  .IsRequired()
                  .HasDefaultValue(false);

            entity.Property(x => x.CreatedAt)
                  .IsRequired();
        });

        builder.Entity<Category>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Name)
                  .IsRequired()
                  .HasMaxLength(50);

            entity.HasData(
                new Category { Id = 1, Name = "Wallet" },
                new Category { Id = 2, Name = "Phone" },
                new Category { Id = 3, Name = "Keys" },
                new Category { Id = 4, Name = "Bag" },
                new Category { Id = 5, Name = "Documents" },
                new Category { Id = 6, Name = "Watch" },
                new Category { Id = 7, Name = "Jewelry" },
                new Category { Id = 8, Name = "Other" }
            );
        });

        builder.Entity<ItemPost>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Title)
                  .IsRequired()
                  .HasMaxLength(150);

            entity.Property(x => x.Description)
                  .IsRequired()
                  .HasMaxLength(2000);

            entity.Property(x => x.Slug)
                  .IsRequired()
                  .HasMaxLength(220);

            entity.HasIndex(x => x.Slug)
                  .IsUnique();

            entity.Property(x => x.Location)
                  .IsRequired()
                  .HasMaxLength(200);

            entity.Property(x => x.CreatedAt)
                  .IsRequired();

            entity.Property(x => x.Type)
                  .IsRequired();

            entity.Property(x => x.Status)
                  .IsRequired();

            entity.Property(x => x.Color)
                  .IsRequired();

            entity.Property(x => x.EventDate)
                  .IsRequired();

            entity.HasOne(x => x.User)
                  .WithMany(x => x.ItemPosts)
                  .HasForeignKey(x => x.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne<AppUser>()
                  .WithMany()
                  .HasForeignKey(x => x.ReturnedByUserId)
                  .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(x => x.Category)
                  .WithMany(x => x.ItemPosts)
                  .HasForeignKey(x => x.CategoryId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ItemImage>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.Property(x => x.ImageUrl)
                  .IsRequired()
                  .HasMaxLength(500);

            entity.Property(x => x.StoredFileName)
                  .IsRequired()
                  .HasMaxLength(255);

            entity.Property(x => x.ContentType)
                  .IsRequired()
                  .HasMaxLength(100);

            entity.Property(x => x.FileSize)
                  .IsRequired();

            entity.Property(x => x.CreatedAt)
                  .IsRequired();

            entity.HasOne(x => x.ItemPost)
                  .WithMany(x => x.Images)
                  .HasForeignKey(x => x.ItemPostId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Favorite>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.Property(x => x.CreatedAt)
                  .IsRequired();

            entity.HasOne(x => x.User)
                  .WithMany()
                  .HasForeignKey(x => x.UserId)
                  .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(x => x.ItemPost)
                  .WithMany()
                  .HasForeignKey(x => x.ItemPostId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => new { x.UserId, x.ItemPostId })
                  .IsUnique();
        });

        builder.Entity<Report>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.Property(x => x.Description)
                  .HasMaxLength(1000);

            entity.Property(x => x.CreatedAt)
                  .IsRequired();

            entity.Property(x => x.Reason)
                  .IsRequired();

            entity.Property(x => x.Status)
                  .IsRequired();

            entity.HasOne(x => x.ReporterUser)
                  .WithMany(x => x.Reports)
                  .HasForeignKey(x => x.ReporterUserId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.ItemPost)
                  .WithMany(x => x.Reports)
                  .HasForeignKey(x => x.ItemPostId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.ReviewedByUser)
                  .WithMany(x => x.ReviewedReports)
                  .HasForeignKey(x => x.ReviewedByUserId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => new { x.ReporterUserId, x.ItemPostId })
                  .IsUnique();
        });

        builder.Entity<ItemClaim>(entity =>
        {
            entity.Property(x => x.Details).HasMaxLength(1000);

            entity.HasOne(x => x.ItemPost)
                .WithMany()
                .HasForeignKey(x => x.ItemPostId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Claimant)
                .WithMany()
                .HasForeignKey(x => x.ClaimantId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => new { x.ItemPostId, x.ClaimantId })
                .IsUnique();

            // One accepted claim per post.
            entity.HasIndex(x => x.ItemPostId)
                .IsUnique()
                .HasFilter($"\"Status\" = {(int)ClaimStatus.Accepted}");
        });

        builder.Entity<UserBlock>(entity =>
        {
            entity.HasKey(x => new { x.BlockerId, x.BlockedId });

            entity.HasOne(x => x.Blocker)
                .WithMany()
                .HasForeignKey(x => x.BlockerId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Blocked)
                .WithMany()
                .HasForeignKey(x => x.BlockedId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<MatchAlert>(entity =>
        {
            entity.HasOne(x => x.Post)
                .WithMany()
                .HasForeignKey(x => x.PostId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Match)
                .WithMany()
                .HasForeignKey(x => x.MatchId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => new { x.PostId, x.MatchId })
                .IsUnique();
        });

        builder.Entity<Chat>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.CreatedAt).IsRequired();

            entity.HasOne(x => x.ItemPost)
                .WithMany()
                .HasForeignKey(x => x.ItemPostId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.InitiatorUser)
                .WithMany()
                .HasForeignKey(x => x.InitiatorUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.RecipientUser)
                .WithMany()
                .HasForeignKey(x => x.RecipientUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => new { x.ItemPostId, x.InitiatorUserId, x.RecipientUserId })
                .IsUnique();
        });

        builder.Entity<ChatMessage>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Content).IsRequired().HasMaxLength(2000);
            entity.Property(x => x.SentAt).IsRequired();
            entity.Property(x => x.IsRead).IsRequired().HasDefaultValue(false);

            entity.HasOne(x => x.Chat)
                .WithMany(x => x.Messages)
                .HasForeignKey(x => x.ChatId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Sender)
                .WithMany()
                .HasForeignKey(x => x.SenderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => x.ChatId);
            entity.HasIndex(x => x.SentAt);
        });
    }

    /// <summary>PostgreSQL stores instants in UTC, and Npgsql rejects any other offset.</summary>
    private sealed class UtcConverter() : ValueConverter<DateTimeOffset, DateTimeOffset>(
        value => value.ToUniversalTime(),
        value => value);
}
