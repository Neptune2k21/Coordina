using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

public sealed class BoardWorkflowEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Theory]
  [InlineData("BASIC", new[] { "TODO", "IN_PROGRESS", "DONE" })]
  [InlineData("AGILE_SCRUM", new[] { "TODO", "TODO", "IN_PROGRESS", "IN_PROGRESS", "DONE" })]
  [InlineData("BUG_TRACKING", new[] { "TODO", "IN_PROGRESS", "IN_PROGRESS", "DONE" })]
  [InlineData("PRODUCT_ROADMAP", new[] { "TODO", "TODO", "IN_PROGRESS", "DONE" })]
  public async Task TemplateBoards_ExposeDeclaredStatuses(
    string template,
    string[] expectedStatuses)
  {
    var board = (await BoardScope.CreateAsync(Api, template)).Board;

    Assert.Equal(expectedStatuses, StatusesOf(board));
    Assert.All(
      board.Lists.SelectMany(list => list.Cards.Select(card => (list, card))),
      item => Assert.Equal(item.list.TaskStatus == "DONE", item.card.IsCompleted));
  }

  [Theory]
  [InlineData(new[] { "Only" }, new[] { "TODO" })]
  [InlineData(new[] { "Open", "Closed" }, new[] { "TODO", "DONE" })]
  [InlineData(new[] { "Inbox", "Build", "Verify", "Live" }, new[] { "TODO", "IN_PROGRESS", "IN_PROGRESS", "DONE" })]
  public async Task CustomBoard_AssignsStatusesByPosition(
    string[] titles,
    string[] expectedStatuses)
  {
    var board = (await BoardScope.CreateAsync(Api, "CUSTOM", titles)).Board;

    Assert.Equal(expectedStatuses, StatusesOf(board));
  }

  [Fact]
  public async Task CreateList_WithoutStatus_DefaultsToTodo()
  {
    var scope = await BoardScope.CreateAsync(Api, "CUSTOM", ["Open", "Closed"]);

    var updated = await scope.SendForAsync<BoardResponse>(HttpMethod.Post, "/lists", new { title = "Later" });

    Assert.Equal("TODO", updated.Lists.Single(list => list.Title == "Later").TaskStatus);
  }

  [Fact]
  public async Task CreateList_WithStatus_UsesIt()
  {
    var scope = await BoardScope.CreateAsync(Api, "CUSTOM", ["Open", "Closed"]);

    var updated = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Post, "/lists", new { title = "Doing", taskStatus = "in_progress" });

    Assert.Equal(
      "IN_PROGRESS",
      updated.Lists.Single(list => list.Title == "Doing").TaskStatus);
  }

  [Fact]
  public async Task CreateList_WithUnknownStatus_ReturnsValidationProblem()
  {
    var scope = await BoardScope.CreateAsync(Api, "CUSTOM", ["Open", "Closed"]);

    using var response = await scope.SendAsync(
      HttpMethod.Post, "/lists", new { title = "Doing", taskStatus = "BLOCKED" });

    await ApiAssert.ValidationErrorAsync(response, "TaskStatus");
  }

  [Fact]
  public async Task RenameList_DoesNotChangeTaskStatus()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var doneList = ListWithStatus(scope.Board, "DONE");

    var renamed = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/lists/{doneList.Id}", new { title = "Backlog" });

    var list = renamed.List(doneList.Id);
    Assert.Equal("Backlog", list.Title);
    Assert.Equal("DONE", list.TaskStatus);
  }

  [Fact]
  public async Task DeleteList_MovingItsCardsToAListThatDoesNotExist_IsNotFound_AndKeepsTheCards()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var doing = ListWithStatus(scope.Board, "IN_PROGRESS");
    await scope.AddCardAsync(doing.Id, "Keep me");
    var before = (await scope.GetBoardAsync()).List(doing.Id).Cards.Select(card => card.Id).ToArray();

    using var response = await scope.SendAsync(HttpMethod.Delete, $"/lists/{doing.Id}?moveCardsTo={Guid.NewGuid()}");

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    Assert.Equal(before, (await scope.GetBoardAsync()).List(doing.Id).Cards.Select(card => card.Id));
  }

  [Fact]
  public async Task DeleteList_WithCardsAndNowhereToMoveThem_IsRejected()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var doing = ListWithStatus(scope.Board, "IN_PROGRESS");
    await scope.AddCardAsync(doing.Id, "Keep me");

    using var nowhere = await scope.SendAsync(HttpMethod.Delete, $"/lists/{doing.Id}");
    using var itself = await scope.SendAsync(HttpMethod.Delete, $"/lists/{doing.Id}?moveCardsTo={doing.Id}");

    await ApiAssert.ValidationErrorAsync(nowhere, "MoveCardsTo");
    await ApiAssert.ValidationErrorAsync(itself, "MoveCardsTo");
  }

  [Fact]
  public async Task CreateCard_InDoneList_IsCompleted()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");

    var card = await scope.AddCardAsync(ListWithStatus(scope.Board, "DONE").Id, "Already shipped");

    Assert.True(card.IsCompleted);
    Assert.NotNull(card.CompletedAt);
  }

  [Fact]
  public async Task MoveCard_IntoDoneList_CompletesCard()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var created = await scope.AddCardAsync(ListWithStatus(scope.Board, "TODO").Id, "Ship");
    var doneList = ListWithStatus(scope.Board, "DONE");

    var moved = await MoveCardAsync(scope, created.Id, doneList.Id);

    var card = moved.Card(created.Id);
    Assert.Equal(doneList.Id, card.ListId);
    Assert.True(card.IsCompleted);
    Assert.NotNull(card.CompletedAt);
  }

  [Fact]
  public async Task MoveCard_OutOfDoneList_ReopensCard()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var created = await scope.AddCardAsync(ListWithStatus(scope.Board, "DONE").Id, "Regressed");
    var activeList = ListWithStatus(scope.Board, "IN_PROGRESS");

    var moved = await MoveCardAsync(scope, created.Id, activeList.Id);

    var card = moved.Card(created.Id);
    Assert.Equal(activeList.Id, card.ListId);
    Assert.False(card.IsCompleted);
    Assert.Null(card.CompletedAt);
  }

  [Fact]
  public async Task CompleteCard_MovesToFirstDoneList()
  {
    var scope = await BoardScope.CreateAsync(Api, "BUG_TRACKING");
    var card = await scope.AddCardAsync(ListWithStatus(scope.Board, "TODO").Id, "Fix crash");

    var completed = await scope.UpdateCardAsync(card.Id, new { isCompleted = true });

    var updated = completed.Card(card.Id);
    Assert.Equal(ListWithStatus(scope.Board, "DONE").Id, updated.ListId);
    Assert.True(updated.IsCompleted);
  }

  [Fact]
  public async Task ReopenCard_MovesToFirstTodoList()
  {
    var scope = await BoardScope.CreateAsync(Api, "AGILE_SCRUM");
    var card = await scope.AddCardAsync(ListWithStatus(scope.Board, "DONE").Id, "Reopen me");

    var reopened = await scope.UpdateCardAsync(card.Id, new { isCompleted = false });

    var updated = reopened.Card(card.Id);
    var backlog = scope.Board.Lists.Single(list => list.Title == "Backlog");
    Assert.Equal(backlog.Id, updated.ListId);
    Assert.False(updated.IsCompleted);
  }

  [Fact]
  public async Task CompleteCard_WithoutDoneList_ReturnsConflictAndPreservesCard()
  {
    var scope = await BoardScope.CreateAsync(Api, "CUSTOM", ["Only"]);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Stuck");

    using var response = await scope.SendAsync(
      HttpMethod.Patch, $"/cards/{card.Id}", new { isCompleted = true, title = "Renamed while stuck" });

    Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    var unchanged = (await scope.GetBoardAsync()).Card(card.Id);
    Assert.Equal("Stuck", unchanged.Title);
    Assert.False(unchanged.IsCompleted);
    Assert.Equal(card.ListId, unchanged.ListId);
  }

  // Only a blank board can lack a TODO list: every other board starts with
  // one, and its last TODO list cannot be removed.
  [Fact]
  public async Task ReopenCard_WithoutTodoList_ReturnsConflictAndPreservesCard()
  {
    var scope = await BoardScope.CreateAsync(Api, "BLANK");
    var shipped = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Post, "/lists", new { title = "Shipped", taskStatus = "DONE" });
    var card = await scope.AddCardAsync(shipped.Lists.Single().Id, "Shipped already");

    using var response = await scope.SendAsync(HttpMethod.Patch, $"/cards/{card.Id}", new { isCompleted = false });

    Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    Assert.True((await scope.GetBoardAsync()).Card(card.Id).IsCompleted);
  }

  [Fact]
  public async Task UpdateCard_WithoutCompletionChange_StaysInList()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var activeList = ListWithStatus(scope.Board, "IN_PROGRESS");
    var card = await scope.AddCardAsync(activeList.Id, "Polish");

    var updated = await scope.UpdateCardAsync(card.Id, new { title = "Polish UI" });

    var renamed = updated.Card(card.Id);
    Assert.Equal("Polish UI", renamed.Title);
    Assert.Equal(activeList.Id, renamed.ListId);
    Assert.False(renamed.IsCompleted);
  }

  [Fact]
  public async Task CardSize_CanBeSetKeptAndCleared()
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");
    var card = await scope.AddCardAsync(ListWithStatus(scope.Board, "TODO").Id, new { title = "Size me", size = "xs" });
    Assert.Equal("XS", card.Size);

    var updated = await scope.UpdateCardAsync(card.Id, new { size = "XL" });
    Assert.Equal("XL", updated.Card(card.Id).Size);

    var kept = await scope.UpdateCardAsync(card.Id, new { title = "Sized" });
    Assert.Equal("XL", kept.Card(card.Id).Size);

    var cleared = await scope.UpdateCardAsync(card.Id, new { clearSize = true });
    Assert.Null(cleared.Card(card.Id).Size);
  }

  [Theory]
  [InlineData("XXXL")]
  [InlineData("30")]
  public async Task CardSize_Unknown_ReturnsValidationProblem(string size)
  {
    var scope = await BoardScope.CreateAsync(Api, "BASIC");

    using var response = await scope.SendAsync(
      HttpMethod.Post,
      $"/lists/{ListWithStatus(scope.Board, "TODO").Id}/cards",
      new { title = "Too odd", size });

    await ApiAssert.ValidationErrorAsync(response, "Size");
  }

  private static string[] StatusesOf(BoardResponse board) =>
    board.Lists
      .OrderBy(list => list.Position)
      .Select(list => list.TaskStatus)
      .ToArray();

  private static BoardListResponse ListWithStatus(BoardResponse board, string status) =>
    board.Lists
      .OrderBy(list => list.Position)
      .First(list => list.TaskStatus == status);

  private static Task<BoardResponse> MoveCardAsync(BoardScope scope, string cardId, string listId) =>
    scope.SendForAsync<BoardResponse>(HttpMethod.Patch, $"/cards/{cardId}/move", new { listId });
}
