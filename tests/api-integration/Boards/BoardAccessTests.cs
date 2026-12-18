using System.Net;
using System.Text.Json;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

/// <summary>
/// Who may reach a board, route by route. Someone outside the workspace learns
/// nothing, not even that the board exists; a completed project can still be
/// read but no longer changed.
/// </summary>
public sealed class BoardAccessTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  public static TheoryData<string, string> Reads => new()
  {
    { "GET", "/graph" },
    { "GET", "/planning-preferences" },
    { "GET", "/milestones" },
    { "GET", "/cards/{card}/dependency-analysis" },
    { "GET", "/plan" },
    { "GET", "/learning" },
    { "GET", "/events" }
  };

  public static TheoryData<string, string> Writes => new()
  {
    { "POST", "/lists" },
    { "PATCH", "/lists/{list}" },
    { "DELETE", "/lists/{empty}" },
    { "POST", "/lists/{list}/cards" },
    { "PATCH", "/cards/{card}" },
    { "PATCH", "/cards/{card}/move" },
    { "DELETE", "/cards/{card}" },
    { "POST", "/cards/{card}/comments" },
    { "PATCH", "/cards/{card}/comments/{comment}" },
    { "DELETE", "/cards/{card}/comments/{comment}" },
    { "POST", "/cards/{card}/subtasks" },
    { "PATCH", "/cards/{card}/subtasks/{subtask}" },
    { "DELETE", "/cards/{card}/subtasks/{subtask}" },
    { "POST", "/cards/{card}/dependencies" },
    { "DELETE", "/cards/{card}/dependencies/{blocker}" }
  };

  [Theory]
  [MemberData(nameof(Reads))]
  [MemberData(nameof(Writes))]
  public async Task Outsider_GetsNotFound_AndChangesNothing(string method, string route)
  {
    var board = await SharedBoardAsync();
    var outsider = await Api.RegisterAsync("Outsider");

    using var response = await board.SendAsync(method, route, outsider.AccessToken);

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    Assert.Equal(Json(board.Before), Json(await board.Scope.GetBoardAsync()));
  }

  [Theory]
  [MemberData(nameof(Writes))]
  public async Task CompletedProject_RefusesEveryChange(string method, string route)
  {
    var board = await SharedBoardAsync();
    await Api.UpdateProjectAsync(
      board.Scope.Owner.AccessToken, board.Scope.Workspace.Id, board.Scope.Project.Id, new { status = "COMPLETED" });
    var before = await board.Scope.GetBoardAsync();

    using var response = await board.SendAsync(method, route, board.Scope.Owner.AccessToken);

    Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    Assert.Equal(Json(before), Json(await board.Scope.GetBoardAsync()));
  }

  [Theory]
  [MemberData(nameof(Reads))]
  public async Task CompletedProject_CanStillBeRead(string method, string route)
  {
    var board = await SharedBoardAsync();
    await Api.UpdateProjectAsync(
      board.Scope.Owner.AccessToken, board.Scope.Workspace.Id, board.Scope.Project.Id, new { status = "COMPLETED" });

    using var response = await board.SendAsync(method, route, board.Scope.Owner.AccessToken);

    Assert.True(response.IsSuccessStatusCode, $"{method} {route} returned {(int)response.StatusCode}");
  }

  // Responses hold collections, which records compare by reference.
  private static string Json(BoardResponse board) => JsonSerializer.Serialize(board);

  // A board with something behind every route: a card with a comment, a
  // subtask and a dependency, and an empty list that could be deleted.
  private async Task<SharedBoard> SharedBoardAsync()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Card");
    var blocker = await scope.AddCardAsync(scope.FirstList.Id, "Blocker");
    await scope.AddDependencyAsync(card.Id, blocker.Id);
    var comment = await scope.AddCommentAsync(card.Id, "Looks good");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Check");
    var empty = (await scope.SendForAsync<BoardResponse>(HttpMethod.Post, "/lists", new { title = "Spare" }))
      .Lists.Single(list => list.Title == "Spare");
    var ids = new Dictionary<string, string>
    {
      ["{list}"] = scope.FirstList.Id,
      ["{empty}"] = empty.Id,
      ["{card}"] = card.Id,
      ["{blocker}"] = blocker.Id,
      ["{comment}"] = comment.Id,
      ["{subtask}"] = subtask.Id
    };

    return new SharedBoard(scope, ids, await scope.GetBoardAsync());
  }

  private sealed record SharedBoard(BoardScope Scope, IReadOnlyDictionary<string, string> Ids, BoardResponse Before)
  {
    public Task<HttpResponseMessage> SendAsync(string method, string route, string accessToken)
    {
      var path = Ids.Aggregate(route, (resolved, id) => resolved.Replace(id.Key, id.Value, StringComparison.Ordinal));

      return Scope.SendAsync(new HttpMethod(method), path, BodyFor(method, route), accessToken);
    }

    // A body valid for the route, so only access decides the answer.
    private object? BodyFor(string method, string route) =>
      (method, route) switch
      {
        ("POST", "/lists") => new { title = "Later" },
        ("PATCH", "/lists/{list}") => new { title = "Renamed" },
        ("POST", "/lists/{list}/cards") => new { title = "New card" },
        ("PATCH", "/cards/{card}") => new { title = "Renamed card" },
        ("PATCH", "/cards/{card}/move") => new { listId = Ids["{list}"], position = 0 },
        ("POST", "/cards/{card}/comments") => new { body = "Another comment" },
        ("PATCH", "/cards/{card}/comments/{comment}") => new { body = "Edited" },
        ("POST", "/cards/{card}/subtasks") => new { title = "Another check" },
        ("PATCH", "/cards/{card}/subtasks/{subtask}") => new { isCompleted = true },
        ("POST", "/cards/{card}/dependencies") => new { dependsOnCardId = Ids["{blocker}"] },
        _ => null
      };
  }
}
