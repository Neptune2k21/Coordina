using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Application.Graph;
using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Unit.Tests.Boards;

public sealed class BoardDependencyGraphTests
{
  private static readonly DateOnly Today = new(2026, 11, 18);

  private readonly NativeGuidGraphEngine _graphEngine = new();
  private readonly Guid _me = Guid.NewGuid();

  [Fact]
  public void AnalyzeCard_ForACardNotOnTheBoard_ReturnsNull()
  {
    var board = PlanningBoards.Board(PlanningBoards.Card("Alone"));

    Assert.Null(BoardDependencyGraph.AnalyzeCard(_graphEngine, board, Guid.NewGuid(), []));
  }

  [Fact]
  public void AnalyzeCard_IsBlockedOnlyByOpenDependencies()
  {
    var done = PlanningBoards.Card("Done") with { IsCompleted = true };
    var open = PlanningBoards.Card("Open");
    var card = PlanningBoards.Card("Card").DependingOn(done, open);

    var analysis = BoardDependencyGraph.AnalyzeCard(_graphEngine, PlanningBoards.Board(done, open, card), card.Id, []);

    Assert.NotNull(analysis);
    Assert.False(analysis.IsUnblocked);
    Assert.Equal(open.Id, Assert.Single(analysis.BlockingDependencies).Id);
  }

  [Fact]
  public void AnalyzeCard_UnlocksTheOpenDependentsThatWaitOnNothingElse()
  {
    var card = PlanningBoards.Card("Card");
    var other = PlanningBoards.Card("Other open card");
    var done = PlanningBoards.Card("Done") with { IsCompleted = true };
    var onlyThis = PlanningBoards.Card("Only this").DependingOn(card);
    var thisAndDone = PlanningBoards.Card("This and done").DependingOn(card, done);
    var thisAndOpen = PlanningBoards.Card("This and open").DependingOn(card, other);
    var finished = (PlanningBoards.Card("Finished") with { IsCompleted = true }).DependingOn(card);
    var board = PlanningBoards.Board(card, other, done, onlyThis, thisAndDone, thisAndOpen, finished);

    var analysis = BoardDependencyGraph.AnalyzeCard(_graphEngine, board, card.Id, []);

    Assert.Equal(
      ["Only this", "This and done"],
      analysis!.DirectlyUnlockedDependents.Select(dependent => dependent.Title).Order());
  }

  [Fact]
  public void AnalyzeCard_ListsOnlySuggestionsThatAreOnTheBoard()
  {
    var card = PlanningBoards.Card("Card");
    var suggestion = PlanningBoards.Card("Suggestion");

    var analysis = BoardDependencyGraph.AnalyzeCard(
      _graphEngine,
      PlanningBoards.Board(card, suggestion),
      card.Id,
      [suggestion.Id, Guid.NewGuid()]);

    Assert.Equal(suggestion.Id, Assert.Single(analysis!.SuggestedDependencies).Id);
  }

  [Fact]
  public void AnalyzeBoard_CountsACardWaitingOnACardOffTheBoardAsBlocked()
  {
    var gone = PlanningBoards.Card("Deleted elsewhere");
    var card = PlanningBoards.Card("Card").DependingOn(gone);
    var free = PlanningBoards.Card("Free");

    var analysis = Analyze(PlanningBoards.Board(card, free));

    Assert.Equal(free.Id, Assert.Single(analysis.UnblockedCards).Id);
  }

  [Theory]
  [InlineData(-1, "Overdue")]
  [InlineData(0, "Due today")]
  [InlineData(3, "Due in 3d")]
  [InlineData(7, "Due in 7d")]
  public void AnalyzeBoard_SaysWhenACardIsDue(int days, string reason)
  {
    var card = PlanningBoards.Card("Card") with { DueDate = Today.AddDays(days) };

    Assert.Contains(reason, Reasons(Analyze(PlanningBoards.Board(card)), card));
  }

  [Fact]
  public void AnalyzeBoard_SaysNothingAboutADueDateMoreThanAWeekAway()
  {
    var card = PlanningBoards.Card("Card") with { DueDate = Today.AddDays(8) };

    Assert.DoesNotContain(
      Reasons(Analyze(PlanningBoards.Board(card)), card),
      reason => reason.StartsWith("Due", StringComparison.Ordinal) || reason == "Overdue");
  }

  [Fact]
  public void AnalyzeBoard_GivesTheReasonsACardIsWorthTaking()
  {
    var card = PlanningBoards.Card("Card", _me) with
    {
      Priority = BoardCardPriority.High,
      Subtasks = [PlanningBoards.Subtask("One", isCompleted: true), PlanningBoards.Subtask("Two")]
    };
    var dependent = PlanningBoards.Card("Dependent").DependingOn(card);

    var reasons = Reasons(Analyze(PlanningBoards.Board(dependent).WithStarted(card)), card);

    Assert.Equal("Ready now", reasons[0]);
    Assert.Contains("Assigned to you", reasons);
    Assert.Contains("Already in progress", reasons);
    Assert.Contains("Unlocks 1", reasons);
    Assert.True(reasons.Length <= 6);
  }

  [Fact]
  public void AnalyzeBoard_CountsTheBlockersOfACardThatIsNotReady()
  {
    var first = PlanningBoards.Card("First");
    var second = PlanningBoards.Card("Second");
    var card = PlanningBoards.Card("Card").DependingOn(first, second);

    var analysis = Analyze(PlanningBoards.Board(first, second, card));
    var item = analysis.PlanItems.SingleOrDefault(planItem => planItem.Card.Id == card.Id);

    Assert.NotNull(item);
    Assert.False(item.IsActionable);
    Assert.Equal("2 blockers", item.Reasons.First());
  }

  [Fact]
  public void AnalyzeBoard_SuggestsAtMostFiveNextCards()
  {
    var cards = Enumerable.Range(1, 7).Select(index => PlanningBoards.Card($"Card {index}")).ToArray();

    var analysis = Analyze(PlanningBoards.Board(cards));

    Assert.Equal(5, analysis.NextCards.Count);
  }

  [Fact]
  public void AnalyzeBoard_WithASizeLimit_SaysWhetherEachCardFits()
  {
    var small = PlanningBoards.Card("Small") with { Size = CardSize.S };
    var large = PlanningBoards.Card("Large") with { Size = CardSize.Xl };
    var unsized = PlanningBoards.Card("Unsized") with { Size = null };
    var preferences = new BoardPlanningPreferences(_me, CardSize.M, null, true, true);

    var analysis = BoardDependencyGraph.AnalyzeBoard(
      _graphEngine,
      PlanningBoards.Board(small, large, unsized),
      preferences,
      Today);

    Assert.Contains("Fits your focus slot", Reasons(analysis, small));
    Assert.Contains("Bigger than M", Reasons(analysis, large));
    Assert.Contains("Size unknown", Reasons(analysis, unsized));
  }

  [Fact]
  public void ToWorkItems_TellsTheEngineWhoACardIsFor()
  {
    var mine = PlanningBoards.Card("Mine", _me, Guid.NewGuid());
    var theirs = PlanningBoards.Card("Theirs", Guid.NewGuid());
    var nobodys = PlanningBoards.Card("Nobody's");
    var board = PlanningBoards.Board(mine, theirs, nobodys);

    var items = BoardDependencyGraph
      .ToWorkItems(board, BoardDependencyGraph.ToGraph(board).Cards, Today, Preferences())
      .ToDictionary(item => item.Node);

    Assert.Equal(GraphAssignment.Requester, items[mine.Id].Assignment);
    Assert.Equal(GraphAssignment.Others, items[theirs.Id].Assignment);
    Assert.Equal(GraphAssignment.Unassigned, items[nobodys.Id].Assignment);
  }

  [Fact]
  public void ToWorkItems_GivesDueDaysPriorityProgressAndContext()
  {
    var started = PlanningBoards.Card("Started") with
    {
      Priority = BoardCardPriority.Medium,
      DueDate = Today.AddDays(4),
      Labels = ["#Backend"],
      Subtasks = [PlanningBoards.Subtask("One", isCompleted: true), PlanningBoards.Subtask("Two")]
    };
    var waiting = PlanningBoards.Card("Waiting");
    var board = PlanningBoards.Board(waiting).WithStarted(started);
    var preferences = Preferences() with { Context = "backend" };

    var items = BoardDependencyGraph
      .ToWorkItems(board, BoardDependencyGraph.ToGraph(board).Cards, Today, preferences)
      .ToDictionary(item => item.Node);

    Assert.Equal(
      (2, 4, 2, 1, true, true),
      (items[started.Id].Priority, items[started.Id].DueDays, items[started.Id].SubtaskTotal,
        items[started.Id].SubtaskCompleted, items[started.Id].IsInProgress, items[started.Id].IsContextMatch));
    Assert.Equal(
      (0, GraphWorkItem<Guid>.NoDueDate, false, false),
      (items[waiting.Id].Priority, items[waiting.Id].DueDays, items[waiting.Id].IsInProgress,
        items[waiting.Id].IsContextMatch));
  }

  private BoardPlanningPreferences Preferences() => new(_me, null, null, true, true);

  private BoardGraphAnalysis Analyze(ProjectBoard board) =>
    BoardDependencyGraph.AnalyzeBoard(_graphEngine, board, Preferences(), Today);

  private static string[] Reasons(BoardGraphAnalysis analysis, ProjectBoardCard card) =>
    analysis.PlanItems.Single(item => item.Card.Id == card.Id).Reasons.ToArray();
}
