using ItemNest.Domain.Entities;
using ItemNest.Domain.Enums;
using ItemNest.Infrastructure.Services;

namespace ItemNest.Tests;

public class PostMatcherTests
{
    private static ItemPost Post(string title, ItemColor color, string location, int day, string description = "") => new()
    {
        Title = title,
        Description = description,
        Color = color,
        Location = location,
        EventDate = new DateTimeOffset(2026, 12, day, 12, 0, 0, TimeSpan.Zero)
    };

    private static readonly ItemPost LostWallet = Post("Black leather wallet", ItemColor.Black, "Nizami street", 19,
        "Snap button on the front, two bank cards and some cash inside.");

    [Fact]
    public void SameItemInOtherWords_ScoresHigh()
    {
        var found = Post("Black wallet with a snap button", ItemColor.Black, "Nizami street, Baku", 19,
            "Found on a bench. There are cards inside.");

        Assert.InRange(PostMatcher.Score(LostWallet, found), 90, 100);
    }

    [Fact]
    public void AnotherItemOfTheSameKind_IsNotAMatch()
    {
        var found = Post("Dark gray card wallet", ItemColor.Gray, "Elmlar Akademiyasi metro", 21, "Folding wallet.");

        Assert.InRange(PostMatcher.Score(LostWallet, found), 0, PostMatcher.MinimumScore - 1);
    }

    [Fact]
    public void Description_Counts()
    {
        var plain = Post("Wallet", ItemColor.Black, "Nizami street", 19);
        var detailed = Post("Wallet", ItemColor.Black, "Nizami street", 19, "Black leather.");

        Assert.True(PostMatcher.Score(LostWallet, detailed) > PostMatcher.Score(LostWallet, plain));
    }

    [Fact]
    public void Color_SeparatesTheSameModel()
    {
        var lost = Post("Mavi iPhone 13 Pro itirilib", ItemColor.Blue, "Gənclik metro", 10);

        var sameColor = PostMatcher.Score(lost, Post("Mavi iPhone 13 Pro tapılıb", ItemColor.Blue, "Gənclik metro", 10));
        var otherColor = PostMatcher.Score(lost, Post("Ağ iPhone 13 Pro tapılıb", ItemColor.White, "Gənclik metro", 10));

        Assert.Equal(100, sameColor);
        Assert.True(otherColor <= 75, $"{otherColor}");
    }

    [Theory]
    [InlineData(ItemColor.Gold, ItemColor.Yellow)]
    [InlineData(ItemColor.Silver, ItemColor.Gray)]
    [InlineData(ItemColor.Black, ItemColor.Unknown)]
    public void ColorsPeopleMixUp_CountHalf(ItemColor lost, ItemColor found)
    {
        int Score(ItemColor color) =>
            PostMatcher.Score(Post("Ring", lost, "Bulvar", 10), Post("Ring", color, "Bulvar", 10));

        Assert.InRange(Score(found), Score(ItemColor.Red) + 1, Score(lost) - 1);
    }

    [Theory]
    [InlineData("28 May metro", "28 May metro stansiyası, Bakı", true)]
    [InlineData("Əhmədli metro", "ehmedli", true)]
    [InlineData("Əhmədli metro", "Xətai metro", false)]
    [InlineData("Nizami street, Baku", "Fountains Square, Baku", false)]
    [InlineData("Baku", "Baku", true)]
    [InlineData("Baku", "Nizami street, Baku", false)]
    public void Places_AreComparedByTheirNames(string lost, string found, bool isSame)
    {
        int Score(string place) =>
            PostMatcher.Score(Post("Ring", ItemColor.Gold, lost, 10), Post("Ring", ItemColor.Gold, place, 10));

        Assert.Equal(isSame ? Score(lost) : Score("Elsewhere"), Score(found));
    }

    /// <summary>One thousandth of a degree of latitude is about 111 meters.</summary>
    [Theory]
    [InlineData("28 May metro", "Next to the railway station", 0.003, 20)]
    [InlineData("28 May metro", "Next to the railway station", 0.012, 10)]
    [InlineData("Nizami street", "Nizami street", 0.050, 0)]
    public void MarkedPoints_CountInsteadOfPlaceNames(string lost, string found, double distance, int points)
    {
        static ItemPost At(string place, double latitude)
        {
            var post = Post("Ring", ItemColor.Gold, place, 10);
            (post.Latitude, post.Longitude) = (latitude, 49.849);
            return post;
        }
        var elsewhere = PostMatcher.Score(Post("Ring", ItemColor.Gold, "Bulvar", 10), Post("Ring", ItemColor.Gold, "Elmlar", 10));

        Assert.Equal(elsewhere + points, PostMatcher.Score(At(lost, 40.379), At(found, 40.379 + distance)));
    }

    [Theory]
    [InlineData("Lost keys", "Found key", true)]
    [InlineData("Açar itirilib", "Açarları tapılıb", true)]
    [InlineData("Samsung A13", "Samsung A14", false)]
    [InlineData("Lost ring", "Lost chain", false)]
    public void Words_MatchInOtherFormsButNotOtherModels(string lost, string found, bool isSame)
    {
        var score = PostMatcher.Score(
            Post(lost, ItemColor.Gold, "Bulvar", 10), Post(found, ItemColor.Gold, "Bulvar", 10));

        Assert.Equal(isSame, score == 100);
    }

    [Fact]
    public void Date_CountsMostSoonAfterTheLoss()
    {
        int Score(int foundDay) => PostMatcher.Score(
            Post("Ring", ItemColor.Gold, "Bulvar", 12), Post("Ring", ItemColor.Gold, "Bulvar", foundDay));

        Assert.True(Score(13) > Score(20));
        Assert.True(Score(20) > Score(30));
        Assert.True(Score(20) > Score(2), "An item cannot be found long before it was lost.");
    }
}
