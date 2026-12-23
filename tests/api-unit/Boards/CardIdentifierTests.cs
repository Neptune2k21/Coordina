using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Unit.Tests.Boards;

public sealed class CardIdentifierTests
{
  [Fact]
  public void ReadsAsTheProjectKeyThenTheNumber() =>
    Assert.Equal("WEB-12", new CardIdentifier("WEB", 12).ToString());

  [Theory]
  [InlineData("WEB-12")]
  [InlineData("web-12")]
  [InlineData("  Web 12 ")]
  [InlineData("web-012")]
  public void Parse_ReadsWhatPeopleType(string typed) =>
    Assert.Equal(new CardIdentifier("WEB", 12), CardIdentifier.Parse(typed));

  [Theory]
  [InlineData(null)]
  [InlineData("")]
  [InlineData("12")]
  [InlineData("-12")]
  [InlineData("WEB")]
  [InlineData("WEB-")]
  [InlineData("WEB-0")]
  [InlineData("WEB-1.5")]
  [InlineData("WEB-99999999999")]
  [InlineData("Launch day")]
  public void Parse_LeavesTheRestAlone(string? typed) =>
    Assert.Null(CardIdentifier.Parse(typed));
}
