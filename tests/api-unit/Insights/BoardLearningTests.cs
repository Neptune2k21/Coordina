using Coordina.Api.Modules.Boards.Application.Graph;
using Coordina.Api.Modules.Boards.Application.Planning;
using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Modules.Insights.Application;
using Coordina.Api.Modules.Insights.Contracts;
using Coordina.Api.Unit.Tests.Boards;

namespace Coordina.Api.Unit.Tests.Insights;

/// <summary>Whether past forecasts were right, checked once their milestone is done.</summary>
public sealed class BoardLearningTests
{
  private static readonly DateOnly Done = new(2026, 11, 10);

  private static readonly GraphCalibration NothingLearned = new(
    new GraphDurationRatio(0, 1, 1, 1, 0), [], [], 0, 0, 0, 0);

  [Fact]
  public void Milestones_WithoutSnapshots_AreNotChecked()
  {
    var milestone = Completed("Release");

    Assert.Null(Learn([milestone], []).Milestones);
  }

  [Fact]
  public void Milestones_StillOpen_AreNotChecked()
  {
    var open = PlanningBoards.Card("Release") with { MilestoneDate = Done };

    Assert.Null(Learn([open], [Snapshot(open, Done.AddDays(-5), forecast: Done, commit: Done)]).Milestones);
  }

  [Fact]
  public void Milestones_OnlyCountForecastsTakenBeforeTheyWereDone()
  {
    var milestone = Completed("Release");

    var accuracy = Learn(
      [milestone],
      [
        Snapshot(milestone, Done.AddDays(1), forecast: Done, commit: Done),
        Snapshot(milestone, Done.AddDays(5), forecast: Done, commit: Done)
      ]).Milestones;

    Assert.Null(accuracy);
  }

  [Fact]
  public void Milestones_ScoreWhetherTheForecastAndCommitDatesHeld()
  {
    var milestone = Completed("Release");

    var accuracy = Learn(
      [milestone],
      [
        Snapshot(milestone, Done.AddDays(-20), forecast: Done.AddDays(-4), commit: Done.AddDays(2)),
        Snapshot(milestone, Done.AddDays(-10), forecast: Done, commit: Done),
        Snapshot(milestone, Done.AddDays(-5), forecast: Done.AddDays(-2), commit: Done.AddDays(-1)),
        Snapshot(milestone, Done, forecast: Done.AddDays(2), commit: Done.AddDays(3))
      ]).Milestones;

    Assert.NotNull(accuracy);
    Assert.Equal((1, 4), (accuracy.MilestoneCount, accuracy.SnapshotCount));
    Assert.Equal(0.5, accuracy.ForecastMet);
    Assert.Equal(0.75, accuracy.CommitMet);
    Assert.Equal(1, accuracy.MeanSlipDays);
  }

  [Fact]
  public void Milestones_CountOnceEach_HoweverManyForecastsTheyHad()
  {
    var often = Completed("Often forecast");
    var once = Completed("Forecast once");
    var snapshots = Enumerable.Range(1, 9)
      .Select(day => Snapshot(often, Done.AddDays(-day), forecast: Done, commit: Done))
      .Append(Snapshot(once, Done.AddDays(-1), forecast: Done.AddDays(-1), commit: Done.AddDays(-1)))
      .ToArray();

    var accuracy = Learn([often, once], snapshots).Milestones;

    Assert.Equal((2, 10), (accuracy!.MilestoneCount, accuracy.SnapshotCount));
    Assert.Equal(0.5, accuracy.ForecastMet);
  }

  [Fact]
  public void Calibration_ShowsOnlySizesWithCardsAndNamesLabels()
  {
    var card = PlanningBoards.Card("Card") with { Labels = ["backend"] };
    var calibration = NothingLearned with
    {
      Sizes = [new GraphDurationRatio((int)CardSize.S, 1, 1.2, 1.5, 4), new GraphDurationRatio((int)CardSize.L, 1, 1, 1, 0)],
      Labels = [new GraphDurationRatio(0, 0.8, 1, 1.3, 2)]
    };

    var response = BoardLearning.ToResponse(Plan([card]), calibration, []);

    Assert.Equal("S", Assert.Single(response.Sizes).Name);
    Assert.Equal("backend", Assert.Single(response.Labels).Name);
    Assert.Null(response.Team.Name);
  }

  [Fact]
  public void Calibration_WithoutReplayedCards_GivesNoCardAccuracy()
  {
    Assert.Null(BoardLearning.ToResponse(Plan([]), NothingLearned, []).Cards);

    var replayed = BoardLearning.ToResponse(Plan([]), NothingLearned with { ReplayedCount = 6, WithinP50 = 0.5 }, []);

    Assert.Equal(new BoardCardAccuracyResponse(6, 0.5, 0), replayed.Cards);
  }

  private static ProjectBoardCard Completed(string title) =>
    PlanningBoards.Card(title) with
    {
      MilestoneDate = Done,
      IsCompleted = true,
      CompletedAt = new DateTimeOffset(Done, new TimeOnly(15, 0), TimeSpan.Zero)
    };

  private static ForecastSnapshot Snapshot(ProjectBoardCard milestone, DateOnly takenOn, DateOnly forecast, DateOnly commit) =>
    new(milestone.Id, takenOn, Done, forecast, commit, 0.5, 3);

  private static BoardPlan Plan(ProjectBoardCard[] cards) =>
    BoardPlans.Build(PlanningBoards.Board(cards), [], [], PlanningBoards.Now);

  private static BoardLearningResponse Learn(ProjectBoardCard[] cards, ForecastSnapshot[] snapshots) =>
    BoardLearning.ToResponse(Plan(cards), NothingLearned, snapshots);
}
