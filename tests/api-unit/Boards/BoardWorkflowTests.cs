using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Unit.Tests.Boards;

public sealed class BoardWorkflowTests
{
  private static readonly DateTimeOffset Now = new(2026, 11, 18, 9, 0, 0, TimeSpan.Zero);

  [Fact]
  public void FindFirstList_TakesTheLeftmostListWithThatStatus()
  {
    var empty = PlanningBoards.Board();
    var todo = empty.Lists.First();
    var board = empty with
    {
      Lists =
      [
        todo with { Id = Guid.NewGuid(), Title = "Shipped", TaskStatus = BoardTaskStatus.Done, Position = 5 },
        todo with { Id = Guid.NewGuid(), Title = "Done", TaskStatus = BoardTaskStatus.Done, Position = 2 },
        todo
      ]
    };

    Assert.Equal("Done", BoardWorkflow.FindFirstList(board, BoardTaskStatus.Done)?.Title);
    Assert.Null(BoardWorkflow.FindFirstList(board, BoardTaskStatus.InProgress));
  }

  [Fact]
  public void CompletionIn_AListThatIsNotDone_ReopensTheCard()
  {
    var todo = PlanningBoards.Board().Lists.First();
    var done = PlanningBoards.Card("Done") with { IsCompleted = true, CompletedAt = Now.AddDays(-1) };

    Assert.Equal(BoardCardCompletion.Open, BoardWorkflow.CompletionIn(todo, done, Guid.NewGuid(), Now));
  }

  [Fact]
  public void CompletionIn_ADoneList_CompletesTheCardNowByTheUser()
  {
    var doneList = DoneList();
    var userId = Guid.NewGuid();

    var completion = BoardWorkflow.CompletionIn(doneList, PlanningBoards.Card("Open"), userId, Now);

    Assert.Equal(new BoardCardCompletion(true, Now, userId), completion);
  }

  [Fact]
  public void CompletionIn_ADoneList_KeepsWhenAndByWhomAnAlreadyDoneCardWasCompleted()
  {
    var completedBy = Guid.NewGuid();
    var card = PlanningBoards.Card("Done") with
    {
      IsCompleted = true,
      CompletedAt = Now.AddDays(-3),
      CompletedBy = new ProjectBoardCardUser(completedBy, null, null)
    };

    var completion = BoardWorkflow.CompletionIn(DoneList(), card, Guid.NewGuid(), Now);

    Assert.Equal(new BoardCardCompletion(true, Now.AddDays(-3), completedBy), completion);
  }

  private static ProjectBoardList DoneList() =>
    PlanningBoards.Board().Lists.First() with { TaskStatus = BoardTaskStatus.Done };
}
