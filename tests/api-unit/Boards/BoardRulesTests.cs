using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Unit.Tests.Boards;

public sealed class BoardRulesTests
{
  private static readonly DateOnly Today = new(2026, 11, 18);

  [Fact]
  public void ValidateBoard_Custom_GivesTheFirstListTodoTheLastDoneAndTheRestInProgress()
  {
    var errors = ValidateBoard("CUSTOM", ["Backlog", "Build", "Review", "Shipped"], out var lists);

    Assert.False(errors.HasErrors);
    Assert.Equal(["Backlog", "Build", "Review", "Shipped"], lists.Select(list => list.Title));
    Assert.Equal(
      [BoardTaskStatus.Todo, BoardTaskStatus.InProgress, BoardTaskStatus.InProgress, BoardTaskStatus.Done],
      lists.Select(list => list.TaskStatus));
  }

  [Fact]
  public void ValidateBoard_CustomWithOneList_MakesItTodo()
  {
    ValidateBoard("CUSTOM", ["Everything"], out var lists);

    Assert.Equal(BoardTaskStatus.Todo, Assert.Single(lists).TaskStatus);
  }

  [Fact]
  public void ValidateBoard_Custom_TrimsAndDropsBlankAndDuplicateListTitles()
  {
    ValidateBoard("CUSTOM", ["  To Do ", "", "to do", "Done", "   "], out var lists);

    Assert.Equal(["To Do", "Done"], lists.Select(list => list.Title));
  }

  [Fact]
  public void ValidateBoard_CustomWithOnlyBlankListTitles_NeedsAList()
  {
    var errors = ValidateBoard("CUSTOM", ["", "  "], out _);

    Assert.True(errors.Contains("CustomListTitles"));
  }

  [Fact]
  public void ValidateBoard_CustomListTitlePastTheLimit_IsRejected()
  {
    Assert.False(ValidateBoard("CUSTOM", [new string('a', 80)], out _).HasErrors);
    Assert.True(ValidateBoard("CUSTOM", [new string('a', 81)], out _).Contains("CustomListTitles"));
  }

  [Fact]
  public void ValidateBoard_Template_IgnoresCustomListTitles()
  {
    var errors = ValidateBoard("BASIC", [new string('a', 81)], out var lists);

    Assert.False(errors.HasErrors);
    Assert.DoesNotContain(lists, list => list.Title.Length > 80);
  }

  [Theory]
  [InlineData(null)]
  [InlineData("NOT_A_TEMPLATE")]
  public void ValidateBoard_WithoutAKnownTemplate_ReportsItAndBuildsNoList(string? template)
  {
    var errors = BoardRules.ValidateBoard("Board", template, ["To Do"], false, Today, out var parsed, out var lists);

    Assert.True(errors.Contains("Template"));
    Assert.Null(parsed);
    Assert.Empty(lists);
  }

  [Fact]
  public void ValidateBoard_WithExampleCards_KeepsTheirDependenciesWithinTheBoard()
  {
    BoardRules.ValidateBoard("Board", "AGILE_SCRUM", null, true, Today, out _, out var lists);
    var cards = lists.SelectMany(list => list.Cards).ToArray();

    Assert.Contains(cards, card => card.DependsOnCardIds.Count > 0);
    Assert.All(
      cards.SelectMany(card => card.DependsOnCardIds),
      dependency => Assert.Contains(cards, card => card.Id == dependency));
  }

  [Fact]
  public void ValidateBoard_WithoutExampleCards_BuildsEmptyLists()
  {
    BoardRules.ValidateBoard("Board", "AGILE_SCRUM", null, false, Today, out _, out var lists);

    Assert.NotEmpty(lists);
    Assert.All(lists, list => Assert.Empty(list.Cards));
  }

  [Theory]
  [InlineData(null)]
  [InlineData("   ")]
  public void ValidateCardTitle_Blank_IsRequired(string? title)
  {
    Assert.True(BoardRules.ValidateCardTitle(title).Contains("Title"));
  }

  [Fact]
  public void ValidateCardTitle_CountsTheTrimmedTitle()
  {
    Assert.False(BoardRules.ValidateCardTitle($"  {new string('a', 180)}  ").HasErrors);
  }

  [Fact]
  public void ValidateCard_DueToday_IsAccepted_DueYesterdayIsNot()
  {
    Assert.False(ValidateCard(dueDate: Today).HasErrors);
    Assert.True(ValidateCard(dueDate: Today.AddDays(-1)).Contains("DueDate"));
  }

  [Fact]
  public void ValidateCard_LabelPastTheLimit_IsRejected()
  {
    Assert.False(ValidateCard(labels: [new string('a', 32)]).HasErrors);
    Assert.True(ValidateCard(labels: ["ok", new string('a', 33)]).Contains("Labels"));
  }

  [Theory]
  [InlineData("Priority", "URGENT", null)]
  [InlineData("Size", null, "HUGE")]
  public void ValidateCard_UnknownCode_IsRejected(string field, string? priority, string? size)
  {
    Assert.True(ValidateCard(priority: priority, size: size).Contains(field));
  }

  [Fact]
  public void ValidateCard_ParsesPriorityAndSize()
  {
    BoardRules.ValidateCard(
      "Card", null, "HIGH", [], null, "L", default, Today, out var priority, out var size);

    Assert.Equal(BoardCardPriority.High, priority);
    Assert.Equal(CardSize.L, size);
  }

  [Fact]
  public void ValidateCard_MilestoneMovedIntoThePast_IsRejected()
  {
    var change = new BoardRules.MilestoneDateChange(Today.AddDays(-1), Today.AddDays(5));

    Assert.True(ValidateCard(milestoneDate: change).Contains("MilestoneDate"));
  }

  [Fact]
  public void ValidateCard_MilestoneThatSlippedPastItsDate_StaysValidUntilMoved()
  {
    var slipped = Today.AddDays(-3);

    Assert.False(ValidateCard(milestoneDate: new(slipped, slipped)).HasErrors);
    Assert.False(ValidateCard(milestoneDate: new(null, slipped)).HasErrors);
    Assert.False(ValidateCard(milestoneDate: new(Today, slipped)).HasErrors);
  }

  [Fact]
  public void NormalizeLabels_KeepsTwelveDistinctLabelsInOrder()
  {
    var labels = Enumerable.Range(1, 14).Select(index => $"label-{index}").Prepend("LABEL-1").ToArray();

    var normalized = BoardRules.NormalizeLabels(labels);

    Assert.Equal(12, normalized.Length);
    Assert.Equal("LABEL-1", normalized[0]);
    Assert.Equal("label-12", normalized[^1]);
  }

  private static ValidationErrors ValidateBoard(
    string template,
    string[] customListTitles,
    out BoardListSeed[] lists) =>
    BoardRules.ValidateBoard("Board", template, customListTitles, false, Today, out _, out lists);

  private static ValidationErrors ValidateCard(
    DateOnly? dueDate = null,
    string[]? labels = null,
    string? priority = null,
    string? size = null,
    BoardRules.MilestoneDateChange milestoneDate = default) =>
    BoardRules.ValidateCard(
      "Card",
      null,
      priority,
      labels ?? [],
      dueDate,
      size,
      milestoneDate,
      Today,
      out _,
      out _);
}
