using Coordina.Api.Modules.Projects.Domain;

namespace Coordina.Api.Unit.Tests.Projects;

public sealed class ProjectKeyTests
{
  [Theory]
  [InlineData("Website", "WEB")]
  [InlineData("Client portal", "CP")]
  [InlineData("The new mobile app launch", "TNMA")]
  [InlineData("Écran d'accueil", "EDA")]
  [InlineData("2027 roadmap", "ROA")]
  [InlineData("3D", "PRJ")]
  [InlineData("Go", "GO")]
  [InlineData("计划", "PRJ")]
  public void Suggest_ShortensTheName(string name, string key)
  {
    Assert.Equal(key, ProjectKey.Suggest(name, []));
    Assert.True(ProjectKey.IsValid(key));
  }

  [Fact]
  public void Suggest_AddsANumberToAKeyAlreadyTaken()
  {
    Assert.Equal("WEB2", ProjectKey.Suggest("Website", ["WEB"]));
    Assert.Equal("WEB4", ProjectKey.Suggest("Website", ["WEB", "APP", "WEB3", "WEB2"]));
  }

  [Theory]
  [InlineData("WEB", true)]
  [InlineData("W2", true)]
  [InlineData("ABCDEFGH", true)]
  [InlineData("W", false)]
  [InlineData("ABCDEFGHI", false)]
  [InlineData("2WEB", false)]
  [InlineData("web", false)]
  [InlineData("WE-B", false)]
  [InlineData("WÉB", false)]
  public void IsValid_TakesCapitalsAndDigits_ALetterFirst(string key, bool isValid) =>
    Assert.Equal(isValid, ProjectKey.IsValid(key));
}
