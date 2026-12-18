using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Application.Graph;
using Coordina.Api.Modules.Boards.Application.Planning;
using Coordina.Api.Modules.Boards.Contracts;
using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Unit.Tests.Boards;

/// <summary>
/// A milestone's forecast, what to cut from it and who to staff it with. The
/// forecasts come from dates the engine is made to give: one working day from
/// today ends today, so 3 working days end on Friday 20 November. Cuts and
/// staffing run on the real engine.
/// </summary>
public sealed class BoardMilestonePlanningTests
{
  private static readonly DateOnly Friday = new(2026, 11, 20);

  private readonly NativeGuidGraphEngine _graphEngine = new();
  private readonly Guid _ada = Guid.NewGuid();

  [Theory]
  [InlineData(2, 3, "ON_TRACK")]
  [InlineData(3, 3, "ON_TRACK")]
  [InlineData(3, 4, "AT_RISK")]
  [InlineData(4, 5, "LATE")]
  public void Status_ComparesTheForecastAndCommitDatesWithTheTarget(double p50Days, double p85Days, string status)
  {
    var milestone = Milestone("Release", Friday);

    var response = Single(milestone, Forecast(milestone, p50Days, p85Days));

    Assert.Equal(status, response.Status);
  }

  [Fact]
  public void Status_OfAnOpenMilestonePastItsTarget_IsOverdue_WhateverTheForecast()
  {
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(-1));

    var response = Single(milestone, Forecast(milestone, 1, 1));

    Assert.Equal("OVERDUE", response.Status);
  }

  [Fact]
  public void Response_GivesTheDatesAndHowManyDaysTheForecastSlips()
  {
    var milestone = Milestone("Release", Friday);

    var response = Single(milestone, Forecast(milestone, 4, 5));

    Assert.Equal(new DateOnly(2026, 11, 23), response.ForecastDate);
    Assert.Equal(new DateOnly(2026, 11, 24), response.CommitDate);
    Assert.Equal(3, response.SlipDays);
  }

  [Fact]
  public void Milestone_TheEngineDoesNotForecast_IsCompleted_WithoutDates()
  {
    var done = Milestone("Shipped", PlanningBoards.Today.AddDays(-10)) with { IsCompleted = true };

    var response = Single(done, Forecast(Milestone("Other", Friday), 1, 1));

    Assert.Equal("COMPLETED", response.Status);
    Assert.Null(response.ForecastDate);
    Assert.Null(response.SlipDays);
    Assert.Empty(response.Drivers);
  }

  [Fact]
  public void Responses_ListMilestonesSoonestFirst_ThenByTitle()
  {
    var later = Milestone("Later", Friday.AddDays(7));
    var beta = Milestone("Beta", Friday);
    var alpha = Milestone("Alpha", Friday);
    var plan = Plan(PlanningBoards.Board(later, beta, alpha));
    var forecast = new GraphForecast<Guid>(
      [MilestoneForecast(later, 1, 1), MilestoneForecast(beta, 1, 1), MilestoneForecast(alpha, 1, 1)],
      []);

    var responses = BoardMilestoneForecasts.ToResponses(plan, forecast);

    Assert.Equal(["Alpha", "Beta", "Later"], responses.Select(response => response.Title));
  }

  [Fact]
  public void Drivers_AreTheThreeMostCriticalCards_WithoutTheMilestoneOrBarelyCriticalOnes()
  {
    var milestone = Milestone("Release", Friday);
    var cards = Enumerable.Range(1, 5).Select(index => PlanningBoards.Card($"Card {index}")).ToArray();
    var plan = Plan(PlanningBoards.Board([milestone, .. cards]));
    var forecast = new GraphForecast<Guid>(
      [
        MilestoneForecast(milestone, 1, 1) with
        {
          Cards =
          [
            new(milestone.Id, 1, 1),
            new(cards[0].Id, 0.05, 0.9),
            new(cards[1].Id, 0.9, 0.5),
            new(cards[2].Id, 0.6, 0.4),
            new(cards[3].Id, 0.3, 0.2),
            new(cards[4].Id, 0.2, 0.1)
          ]
        }
      ],
      []);

    var drivers = Assert.Single(BoardMilestoneForecasts.ToResponses(plan, forecast)).Drivers;

    Assert.Equal(["Card 2", "Card 3", "Card 4"], drivers.Select(driver => driver.Title));
  }

  [Fact]
  public void Snapshots_KeepEachForecastedMilestoneWithItsTarget()
  {
    var milestone = Milestone("Release", Friday);
    var plan = Plan(PlanningBoards.Board(milestone));

    var snapshot = Assert.Single(BoardMilestoneForecasts.ToSnapshots(plan, Forecast(milestone, 2, 4)));

    Assert.Equal(milestone.Id, snapshot.MilestoneId);
    Assert.Equal(PlanningBoards.Today, snapshot.TakenOn);
    Assert.Equal(Friday, snapshot.TargetDate);
    Assert.Equal(new DateOnly(2026, 11, 19), snapshot.ForecastDate);
    Assert.Equal(new DateOnly(2026, 11, 23), snapshot.CommitDate);
  }

  [Fact]
  public void Scope_OfACardThatIsNotAMilestone_IsNotFound()
  {
    var card = PlanningBoards.Card("Card");

    var result = BoardMilestoneScopes.Evaluate(_graphEngine, Plan(PlanningBoards.Board(card)), card.Id, []);

    Assert.Equal(ErrorKind.NotFound, result.Error?.Kind);
  }

  [Fact]
  public void Scope_OfACompletedMilestone_HasNothingToCut()
  {
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(10)) with { IsCompleted = true };

    var result = BoardMilestoneScopes.Propose(_graphEngine, Plan(PlanningBoards.Board(milestone)), milestone.Id, []);

    Assert.True(result.Error?.Fields.ContainsKey("milestoneId"));
  }

  [Fact]
  public void Scope_OfAMilestoneWhoseTargetHasPassed_IsRejected()
  {
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(-1));

    var result = BoardMilestoneScopes.Propose(_graphEngine, Plan(PlanningBoards.Board(milestone)), milestone.Id, []);

    Assert.Equal(
      "This milestone's target date has passed.",
      Assert.Single(result.Error!.Fields["milestoneId"]));
  }

  [Fact]
  public void Scope_OfAMilestoneDueToday_CanStillBeCut()
  {
    var work = PlanningBoards.Card("Work");
    var milestone = Milestone("Release", PlanningBoards.Today).DependingOn(work);

    var result = BoardMilestoneScopes.Evaluate(
      _graphEngine,
      Plan(PlanningBoards.Board(work, milestone)),
      milestone.Id,
      [work.Id]);

    Assert.True(result.IsSuccess);
  }

  [Fact]
  public void Scope_NamesTheCardsACutTakesOut()
  {
    var api = PlanningBoards.Card("API") with { Size = CardSize.L };
    var docs = PlanningBoards.Card("Docs") with { Size = CardSize.L };
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(14)).DependingOn(api, docs);

    var result = BoardMilestoneScopes.Evaluate(
      _graphEngine,
      Plan(PlanningBoards.Board(api, docs, milestone)),
      milestone.Id,
      [docs.Id]);
    var response = result.Value.ToResponse();

    Assert.Equal(milestone.Id, response.MilestoneId);
    Assert.Equal(PlanningBoards.Today.AddDays(14), response.TargetDate);
    Assert.Equal("Docs", Assert.Single(response.Cuts).Title);
    Assert.True(response.OnTimeAfter >= response.OnTimeBefore);
  }

  [Fact]
  public void Staffing_OfACardThatIsNotAMilestone_IsNotFound()
  {
    var card = PlanningBoards.Card("Card");

    var result = BoardMilestoneStaffings.Evaluate(_graphEngine, Target(PlanningBoards.Board(card), card.Id), []);

    Assert.Equal(ErrorKind.NotFound, result.Error?.Kind);
  }

  [Fact]
  public void Staffing_OfACompletedMilestone_HasNothingToPlan()
  {
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(10)) with { IsCompleted = true };

    var result = BoardMilestoneStaffings.Propose(
      _graphEngine,
      Target(PlanningBoards.Board(milestone), milestone.Id),
      [],
      false);

    Assert.True(result.Error?.Fields.ContainsKey("milestoneId"));
  }

  [Fact]
  public void Staffing_NamesThePeopleItMoves_EvenThoseWhoAreNoLongerMembers()
  {
    var grace = Guid.NewGuid();
    var work = PlanningBoards.Card("Work", _ada);
    var milestone = Milestone("Release", PlanningBoards.Today.AddDays(10)).DependingOn(work);
    var board = PlanningBoards.Board(work, milestone);
    var members = new Dictionary<Guid, BoardCardAssigneeResponse>
    {
      [_ada] = new(_ada, "Ada", "ada@coordina.test")
    };
    var target = new StaffingBoard(BoardPlans.Build(board, [], [_ada, grace], PlanningBoards.Now), milestone.Id, members);

    var result = BoardMilestoneStaffings.Evaluate(
      _graphEngine,
      target,
      [new BoardCardReassignment(work.Id, grace)]);
    var response = result.Value.ToResponse();

    Assert.Equal(new BoardCardAssigneeResponse(grace, null, null), Assert.Single(response.People));
    Assert.True(response.OthersDelayDays >= 0);
  }

  [Fact]
  public void TeamOf_IsWhoeverIsAssignedToAnOpenCard_Once()
  {
    var grace = Guid.NewGuid();
    var board = PlanningBoards.Board(
      PlanningBoards.Card("First", _ada),
      PlanningBoards.Card("Second", _ada, grace),
      PlanningBoards.Card("Done", Guid.NewGuid()) with { IsCompleted = true });

    Assert.Equal([_ada, grace], BoardMilestoneStaffings.TeamOf(board));
  }

  private static ProjectBoardCard Milestone(string title, DateOnly target) =>
    PlanningBoards.Card(title) with { MilestoneDate = target };

  private static BoardMilestoneResponse Single(ProjectBoardCard milestone, GraphForecast<Guid> forecast)
  {
    return Assert.Single(BoardMilestoneForecasts.ToResponses(Plan(PlanningBoards.Board(milestone)), forecast));
  }

  private static GraphForecast<Guid> Forecast(ProjectBoardCard milestone, double p50Days, double p85Days) =>
    new([MilestoneForecast(milestone, p50Days, p85Days)], []);

  private static GraphMilestoneForecast<Guid> MilestoneForecast(
    ProjectBoardCard milestone,
    double p50Days,
    double p85Days) =>
    new(milestone.Id, p50Days, p50Days, p85Days, p85Days, 0.5, 0, p50Days, 1, 0, []);

  private static BoardPlan Plan(ProjectBoard board) => BoardPlans.Build(board, [], [], PlanningBoards.Now);

  private static StaffingBoard Target(ProjectBoard board, Guid milestoneId) =>
    new(Plan(board), milestoneId, new Dictionary<Guid, BoardCardAssigneeResponse>());
}
