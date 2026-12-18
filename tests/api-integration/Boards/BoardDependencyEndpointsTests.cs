using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

/// <summary>What the API refuses when linking cards, and what it does with a link it already has.</summary>
public sealed class BoardDependencyEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private static readonly string[] PaymentLabels = ["payment"];
  private static readonly string[] UnrelatedTitles = ["Office party", "Team offsite", "Hiring plan", "Quarterly budget"];

  [Fact]
  public async Task AddDependency_OnItself_IsRejected()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");

    using var response = await scope.SendAsync(
      HttpMethod.Post, $"/cards/{card.Id}/dependencies", new { dependsOnCardId = card.Id });

    await ApiAssert.ValidationErrorAsync(response, "DependsOnCardId");
    Assert.Empty((await scope.GetBoardAsync()).Card(card.Id).Dependencies);
  }

  [Fact]
  public async Task AddDependency_WithoutACard_IsRejected()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");

    using var response = await scope.SendAsync(
      HttpMethod.Post, $"/cards/{card.Id}/dependencies", new { dependsOnCardId = Guid.Empty });

    await ApiAssert.ValidationErrorAsync(response, "DependsOnCardId");
  }

  [Fact]
  public async Task AddDependency_OnACardOffTheBoard_IsNotFound()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var elsewhere = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");
    var foreign = await elsewhere.AddCardAsync(elsewhere.FirstList.Id, "Foreign");

    using var toForeign = await scope.SendAsync(
      HttpMethod.Post, $"/cards/{card.Id}/dependencies", new { dependsOnCardId = foreign.Id });
    using var fromMissing = await scope.SendAsync(
      HttpMethod.Post, $"/cards/{Guid.NewGuid()}/dependencies", new { dependsOnCardId = card.Id });

    Assert.Equal(HttpStatusCode.NotFound, toForeign.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, fromMissing.StatusCode);
    Assert.Empty((await scope.GetBoardAsync()).Card(card.Id).Dependencies);
  }

  [Fact]
  public async Task AddDependency_ThatExists_ChangesNothing()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");
    var blocker = await scope.AddCardAsync(scope.FirstList.Id, "Blocker");
    await scope.AddDependencyAsync(card.Id, blocker.Id);

    var again = await scope.AddDependencyAsync(card.Id, blocker.Id);

    Assert.Equal(blocker.Id, Assert.Single(again.Card(card.Id).Dependencies).CardId);
  }

  [Fact]
  public async Task RemoveDependency_ThatDoesNotExist_IsNotFound()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");
    var blocker = await scope.AddCardAsync(scope.FirstList.Id, "Blocker");
    await scope.AddDependencyAsync(card.Id, blocker.Id);

    using var removed = await scope.SendAsync(HttpMethod.Delete, $"/cards/{card.Id}/dependencies/{blocker.Id}");
    using var again = await scope.SendAsync(HttpMethod.Delete, $"/cards/{card.Id}/dependencies/{blocker.Id}");

    Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, again.StatusCode);
    Assert.Empty((await scope.GetBoardAsync()).Card(card.Id).Dependencies);
  }

  [Fact]
  public async Task DependencyAnalysis_OfACardThatDoesNotExist_IsNotFound()
  {
    var scope = await BoardScope.CreateAsync(Api);
    await scope.AddCardAsync(scope.FirstList.Id, "Card");

    using var response = await scope.SendAsync(HttpMethod.Get, $"/cards/{Guid.NewGuid()}/dependency-analysis");

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
  }

  [Fact]
  public async Task DependencyAnalysis_SuggestsAtMostEightCards()
  {
    var scope = await BoardScope.CreateAsync(Api);
    foreach (var title in UnrelatedTitles)
    {
      await scope.AddCardAsync(scope.FirstList.Id, title);
    }

    for (var index = 1; index <= 12; index++)
    {
      await scope.AddCardAsync(
        scope.FirstList.Id, new { title = $"Payment gateway step {index}", labels = PaymentLabels });
    }

    var card = await scope.AddCardAsync(
      scope.FirstList.Id, new { title = "Payment gateway release", labels = PaymentLabels });

    var analysis = await scope.SendForAsync<BoardCardDependencyAnalysisResponse>(
      HttpMethod.Get, $"/cards/{card.Id}/dependency-analysis");

    Assert.Equal(8, analysis.SuggestedDependencies.Count);
  }
}
