using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

public sealed class BoardSubtaskEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task CompleteSubtask_RecordsWhoAndWhen_AndReopeningClearsBoth()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Changelog");

    var completed = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { isCompleted = true });
    var reopened = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { isCompleted = false });

    var done = Assert.Single(completed.Card(card.Id).Subtasks);
    Assert.True(done.IsCompleted);
    Assert.NotNull(done.CompletedAt);
    Assert.Equal(scope.Owner.User.Id, done.CompletedBy?.UserId);
    var open = Assert.Single(reopened.Card(card.Id).Subtasks);
    Assert.False(open.IsCompleted);
    Assert.Null(open.CompletedAt);
    Assert.Null(open.CompletedBy);
  }

  [Fact]
  public async Task RenameSubtask_KeepsItsCompletion()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Changelog");
    await scope.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { isCompleted = true });

    var renamed = await scope.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { title = "  Release notes " });

    var updated = Assert.Single(renamed.Card(card.Id).Subtasks);
    Assert.Equal("Release notes", updated.Title);
    Assert.True(updated.IsCompleted);
  }

  [Theory]
  [InlineData("")]
  [InlineData("   ")]
  public async Task RenameSubtask_ToABlankTitle_IsRejected_AndKeepsTheTitle(string title)
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Changelog");

    using var response = await scope.SendAsync(
      HttpMethod.Patch, $"/cards/{card.Id}/subtasks/{subtask.Id}", new { title });

    await ApiAssert.ValidationErrorAsync(response, "Title");
    Assert.Equal("Changelog", Assert.Single((await scope.GetBoardAsync()).Card(card.Id).Subtasks).Title);
  }

  [Fact]
  public async Task CreateSubtask_WithABlankTitle_IsRejected()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");

    using var response = await scope.SendAsync(HttpMethod.Post, $"/cards/{card.Id}/subtasks", new { title = " " });

    await ApiAssert.ValidationErrorAsync(response, "Title");
  }

  [Fact]
  public async Task DeleteSubtask_RemovesItOnce()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");
    var kept = await scope.AddSubtaskAsync(card.Id, "Changelog");
    var removed = await scope.AddSubtaskAsync(card.Id, "Tweet");

    using var deleted = await scope.SendAsync(HttpMethod.Delete, $"/cards/{card.Id}/subtasks/{removed.Id}");
    using var again = await scope.SendAsync(HttpMethod.Delete, $"/cards/{card.Id}/subtasks/{removed.Id}");

    Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, again.StatusCode);
    Assert.Equal(kept.Id, Assert.Single((await scope.GetBoardAsync()).Card(card.Id).Subtasks).Id);
  }

  [Fact]
  public async Task SubtaskRoutes_ForASubtaskOfAnotherCard_ReturnNotFound_AndChangeNothing()
  {
    var scope = await BoardScope.CreateAsync(Api);
    var card = await scope.AddCardAsync(scope.FirstList.Id, "Release");
    var other = await scope.AddCardAsync(scope.FirstList.Id, "Other");
    var subtask = await scope.AddSubtaskAsync(card.Id, "Changelog");

    using var renamed = await scope.SendAsync(
      HttpMethod.Patch, $"/cards/{other.Id}/subtasks/{subtask.Id}", new { title = "Moved?" });
    using var deleted = await scope.SendAsync(HttpMethod.Delete, $"/cards/{other.Id}/subtasks/{subtask.Id}");

    Assert.Equal(HttpStatusCode.NotFound, renamed.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, deleted.StatusCode);
    Assert.Equal("Changelog", Assert.Single((await scope.GetBoardAsync()).Card(card.Id).Subtasks).Title);
  }

  [Fact]
  public async Task CreateSubtask_OnACardThatDoesNotExist_IsNotFound()
  {
    var scope = await BoardScope.CreateAsync(Api);

    using var response = await scope.SendAsync(HttpMethod.Post, $"/cards/{Guid.NewGuid()}/subtasks", new { title = "Lost" });

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
  }
}
