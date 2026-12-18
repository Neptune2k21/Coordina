using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

public sealed class BoardPlanningEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private static readonly string[] FlowLists = ["Todo", "Doing", "Done"];
  private static readonly string[] BackendLabel = ["backend"];

  [Fact]
  public async Task Preferences_RankMyFittingContextCardFirst()
  {
    var scope = await CreateFlowAsync();
    var me = new[] { scope.Owner.User.Id };
    var todo = scope.List("Todo").Id;
    await scope.AddCardAsync(todo, new { title = "Long backend", size = "M", labels = BackendLabel, assigneeIds = me });
    await scope.AddCardAsync(todo, new { title = "Quick backend", size = "XS", labels = BackendLabel, assigneeIds = me });

    var graph = await GetGraphAsync(scope, "?maxSize=S&context=%23Backend");

    var first = graph.PlanItems.First();
    Assert.Equal("Quick backend", first.Card.Title);
    Assert.Equal("XS", first.Size);
    Assert.True(first.FitsMaxSize);
    Assert.True(first.IsAssignedToMe);
    Assert.True(first.IsContextMatch);
    Assert.False(first.IsShortestAlternative);
    Assert.Contains("Fits your focus slot", first.Reasons);
    var longCard = graph.PlanItems.Single(item => item.Card.Title == "Long backend");
    Assert.False(longCard.FitsMaxSize);
    Assert.Contains("Bigger than S", longCard.Reasons);
    Assert.Equal("S", graph.MaxSize);
    Assert.Equal("Backend", graph.Context);
  }

  [Fact]
  public async Task WorkAssignedToSomeoneElse_RanksBelowMine()
  {
    var scope = await CreateFlowAsync();
    var teammate = await scope.AddMemberAsync();
    var todo = scope.List("Todo").Id;
    await scope.AddCardAsync(todo, new { title = "Theirs", priority = "HIGH", assigneeIds = new[] { teammate.User.Id } });
    await scope.AddCardAsync(todo, new { title = "Mine", assigneeIds = new[] { scope.Owner.User.Id } });

    var graph = await GetGraphAsync(scope, string.Empty);

    Assert.Equal("Mine", graph.PlanItems.First().Card.Title);
    Assert.Contains(graph.PlanItems, item => item.Card.Title == "Theirs");
  }

  [Fact]
  public async Task BlockedWork_IsNeverPrimary()
  {
    var scope = await CreateFlowAsync();
    var todo = scope.List("Todo").Id;
    var blocker = await scope.AddCardAsync(todo, "Foundation");
    var blocked = await scope.AddCardAsync(todo, new
    {
      title = "Urgent feature",
      priority = "HIGH",
      dueDate = DateOnly.FromDateTime(DateTime.UtcNow),
      assigneeIds = new[] { scope.Owner.User.Id }
    });
    await scope.AddDependencyAsync(blocked.Id, blocker.Id);

    var graph = await GetGraphAsync(scope, "?maxSize=XS");

    var first = graph.PlanItems.First();
    Assert.True(first.IsActionable);
    Assert.Equal("Foundation", first.Card.Title);
    Assert.False(graph.PlanItems.Single(item => item.Card.Title == "Urgent feature").IsActionable);
  }

  [Fact]
  public async Task NothingFits_FlagsShortestReadyAlternative()
  {
    var scope = await CreateFlowAsync();
    var todo = scope.List("Todo").Id;
    await scope.AddCardAsync(todo, new { title = "A day", size = "M" });
    await scope.AddCardAsync(todo, new { title = "An afternoon", size = "S" });
    await scope.AddCardAsync(todo, "Unknown");

    var graph = await GetGraphAsync(scope, "?maxSize=XS");

    Assert.DoesNotContain(graph.PlanItems, item => item.FitsMaxSize);
    var alternative = Assert.Single(graph.PlanItems, item => item.IsShortestAlternative);
    Assert.Equal("An afternoon", alternative.Card.Title);
  }

  [Fact]
  public async Task CardInProgressList_IsFlaggedInProgress()
  {
    var scope = await CreateFlowAsync();
    await scope.AddCardAsync(scope.List("Doing").Id, "Started");
    await scope.AddCardAsync(scope.List("Todo").Id, "Not started");

    var graph = await GetGraphAsync(scope, string.Empty);

    var first = graph.PlanItems.First();
    Assert.Equal("Started", first.Card.Title);
    Assert.True(first.IsInProgress);
  }

  [Theory]
  [InlineData("?maxSize=HUGE", "MaxSize")]
  [InlineData("?maxSize=90", "MaxSize")]
  [InlineData("?context=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "Context")]
  public async Task InvalidPreferences_ReturnValidationProblem(string query, string field)
  {
    var scope = await CreateFlowAsync();

    using var response = await scope.SendAsync(HttpMethod.Get, $"/graph{query}");

    await ApiAssert.ValidationErrorAsync(response, field);
  }

  [Fact]
  public async Task RepeatedCalls_ReturnTheSameOrder()
  {
    var scope = await CreateFlowAsync();
    var todo = scope.List("Todo").Id;

    for (var index = 0; index < 5; index++)
    {
      await scope.AddCardAsync(todo, new { title = $"Card {index}", size = "XS" });
    }

    var first = await GetGraphAsync(scope, "?maxSize=S");
    var second = await GetGraphAsync(scope, "?maxSize=S");

    Assert.Equal(
      first.PlanItems.Select(item => item.Card.Id),
      second.PlanItems.Select(item => item.Card.Id));
  }

  private static Task<BoardGraphResponse> GetGraphAsync(BoardScope scope, string query) =>
    scope.SendForAsync<BoardGraphResponse>(HttpMethod.Get, $"/graph{query}");

  private Task<BoardScope> CreateFlowAsync() => BoardScope.CreateAsync(Api, "CUSTOM", FlowLists);
}
