using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

/// <summary>
/// Every length and count a board accepts, at its limit and one past it. The
/// value at the limit goes through to PostgreSQL, so a column narrower than
/// its rule fails here too.
/// </summary>
public sealed class BoardLimitsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Theory]
  [InlineData(120, true)]
  [InlineData(121, false)]
  public async Task BoardName_HoldsUpTo120Characters(int length, bool withinLimit)
  {
    using var response = await CreateBoardAsync(new { name = Text(length), template = "BASIC" });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Name");
  }

  [Theory]
  [InlineData(80, true)]
  [InlineData(81, false)]
  public async Task CustomListTitle_HoldsUpTo80Characters(int length, bool withinLimit)
  {
    using var response = await CreateBoardAsync(
      new { name = "Board", template = "CUSTOM", customListTitles = new[] { "To Do", Text(length) } });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "CustomListTitles");
  }

  [Theory]
  [InlineData(80, true)]
  [InlineData(81, false)]
  public async Task ListTitle_HoldsUpTo80Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);

    using var created = await scope.SendAsync(HttpMethod.Post, "/lists", new { title = Text(length) });
    using var renamed = await scope.SendAsync(
      HttpMethod.Patch, $"/lists/{scope.FirstList.Id}", new { title = Text(length) });

    await ApiAssert.WithinLimitAsync(created, withinLimit, "Title");
    await ApiAssert.WithinLimitAsync(renamed, withinLimit, "Title");
  }

  [Theory]
  [InlineData(180, true)]
  [InlineData(181, false)]
  public async Task CardTitle_HoldsUpTo180Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");

    using var created = await scope.SendAsync(
      HttpMethod.Post, $"/lists/{scope.FirstList.Id}/cards", new { title = Text(length) });
    using var renamed = await scope.SendAsync(HttpMethod.Patch, $"/cards/{card.Id}", new { title = Text(length) });

    await ApiAssert.WithinLimitAsync(created, withinLimit, "Title");
    await ApiAssert.WithinLimitAsync(renamed, withinLimit, "Title");
  }

  [Theory]
  [InlineData(2000, true)]
  [InlineData(2001, false)]
  public async Task CardDescription_HoldsUpTo2000Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);

    using var response = await scope.SendAsync(
      HttpMethod.Post, $"/lists/{scope.FirstList.Id}/cards", new { title = "Card", description = Text(length) });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Description");
  }

  [Theory]
  [InlineData(32, true)]
  [InlineData(33, false)]
  public async Task CardLabel_HoldsUpTo32Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);

    using var response = await scope.SendAsync(
      HttpMethod.Post, $"/lists/{scope.FirstList.Id}/cards", new { title = "Card", labels = new[] { Text(length) } });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Labels");
  }

  [Theory]
  [InlineData(180, true)]
  [InlineData(181, false)]
  public async Task SubtaskTitle_HoldsUpTo180Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Subtask");

    using var created = await scope.SendAsync(HttpMethod.Post, $"/cards/{card.Id}/subtasks", new { title = Text(length) });
    using var renamed = await scope.SendAsync(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { title = Text(length) });

    await ApiAssert.WithinLimitAsync(created, withinLimit, "Title");
    await ApiAssert.WithinLimitAsync(renamed, withinLimit, "Title");
  }

  [Theory]
  [InlineData(1000, true)]
  [InlineData(1001, false)]
  public async Task Comment_HoldsUpTo1000Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");

    using var response = await scope.SendAsync(HttpMethod.Post, $"/cards/{card.Id}/comments", new { body = Text(length) });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Body");
  }

  [Theory]
  [InlineData(32, true)]
  [InlineData(33, false)]
  public async Task PlanningContext_HoldsUpTo32Characters(int length, bool withinLimit)
  {
    var scope = await BoardScope.CreateAsync(Api);

    using var read = await scope.SendAsync(HttpMethod.Get, $"/graph?context={Text(length)}");
    using var saved = await scope.SendAsync(HttpMethod.Put, "/planning-preferences", new { context = Text(length) });

    await ApiAssert.WithinLimitAsync(read, withinLimit, "Context");
    await ApiAssert.WithinLimitAsync(saved, withinLimit, "Context");
  }

  private static string Text(int length) => new('a', length);

  // Boards are created in a project of their own: a project has one board.
  private async Task<HttpResponseMessage> CreateBoardAsync(object board)
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);
    var project = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id);

    return await Api.SendAsync(
      HttpMethod.Post, $"/workspaces/{workspace.Id}/projects/{project.Id}/boards", owner.AccessToken, board);
  }
}
