using Coordina.Api.Shared.Search;

namespace Coordina.Api.Unit.Tests.Shared;

public sealed class NameQueryTests
{
  [Theory]
  [InlineData("Écran d'accueil", "ecran d'accueil", NameRank.Exact)]
  [InlineData("Payment spec", "pay", NameRank.Start)]
  [InlineData("Payment  spec", "payment spec", NameRank.Exact)]
  [InlineData("Payment spec", "SPEC", NameRank.WordStarts)]
  [InlineData("Payment spec", "spec pay", NameRank.WordStarts)]
  [InlineData("Checkout (mobile)", "mobile", NameRank.WordStarts)]
  [InlineData("Payment spec", "ment", NameRank.Contained)]
  [InlineData("Œuvre complète", "oeuvre", NameRank.Start)]
  [InlineData("C++ engine", "c++", NameRank.Start)]
  public void AName_RanksByHowCloselyItMatches(string name, string typed, object rank) =>
    Assert.Equal(rank, Query(typed).RankOf(name));

  [Theory]
  [InlineData("Payment spec", "invoice")]
  [InlineData("Payment spec", "payment invoice")]
  [InlineData("Launch notes", "lanuch")]
  public void AnotherName_DoesNotMatch(string name, string typed) =>
    Assert.Null(Query(typed).RankOf(name));

  [Theory]
  [InlineData("Launch notes", "lanuch")]
  [InlineData("Search page", "serach")]
  [InlineData("Maquette accueil", "maquete")]
  [InlineData("Maquette accueil", "acueil maq")]
  [InlineData("Maquette de l'écran", "ércan")]
  [InlineData("Payment spec", "payement")]
  [InlineData("Payment spec", "paymn")]
  [InlineData("Infrastructure", "infrastrcuture")]
  [InlineData("Infrastructure", "infrastrcutrue")]
  public void ASlip_IsForgivenWhenTyposAreAllowed(string name, string typed) =>
    Assert.Equal(NameRank.Typo, Query(typed).WithTypos().RankOf(name));

  [Theory]
  [InlineData("Care team", "card")]
  [InlineData("Page layout", "paye")]
  [InlineData("Desire paths", "design")]
  [InlineData("Special offers", "spectrum")]
  [InlineData("Forecast", "format")]
  public void AnotherWord_IsNotTakenForASlip(string name, string typed) =>
    Assert.Null(Query(typed).WithTypos().RankOf(name));

  [Theory]
  [InlineData(null)]
  [InlineData("")]
  [InlineData(" \t\0 ")]
  public void Nothing_IsNoQuery(string? typed) => Assert.Null(NameQuery.Parse(typed));

  [Fact]
  public void WordsPastTheLimit_AreIgnored() =>
    Assert.Equal(NameQuery.MaxWords, Query("a b c d e f g h i j k").Words.Count);

  private static NameQuery Query(string typed) => NameQuery.Parse(typed)!;
}
