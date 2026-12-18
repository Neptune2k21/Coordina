using Coordina.Api.Modules.Boards.Application.Graph;
using Coordina.Api.Modules.Boards.Application.Planning;
using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Modules.Insights.Application;
using Coordina.Api.Shared.Enums;
using Coordina.Api.Unit.Tests.Boards;

namespace Coordina.Api.Unit.Tests.Insights;

public sealed class BoardInsightsTests
{

  private readonly Guid _ada = Guid.NewGuid();
  private readonly ProjectBoardCard _card = PlanningBoards.Card("Docs");
  private readonly ProjectBoardCard _other = PlanningBoards.Card("API");

  [Fact]
  public void Action_CutCard_NamesTheCardAndTheOthersItTakesOut()
  {
    var response = BoardInsights.ToResponse(Plan(), Action(GraphActionKind.CutCard, droppedCount: 3));

    Assert.Equal("CUT_CARD", response.Kind);
    Assert.Equal((_card.Id, "Docs"), (response.CardId, response.Title));
    Assert.Null(response.UserId);
    Assert.Equal(2, response.AlsoRemoved);
  }

  [Fact]
  public void Action_AssignCard_NamesTheCardAndThePerson()
  {
    var response = BoardInsights.ToResponse(Plan(), Action(GraphActionKind.AssignCard, droppedCount: 0));

    Assert.Equal("ASSIGN_CARD", response.Kind);
    Assert.Equal(_card.Id, response.CardId);
    Assert.Equal(_ada, response.UserId);
    Assert.Equal(0, response.AlsoRemoved);
  }

  [Fact]
  public void Action_AddPerson_IsAboutNoCard()
  {
    var response = BoardInsights.ToResponse(Plan(), Action(GraphActionKind.AddPerson, droppedCount: 0));

    Assert.Equal("ADD_PERSON", response.Kind);
    Assert.Null(response.CardId);
    Assert.Null(response.Title);
    Assert.Null(response.UserId);
  }

  [Theory]
  [InlineData("SIZE")]
  [InlineData("SPLIT")]
  [InlineData("PROGRESS")]
  public void Question_AboutTheCardItself_NamesNoOtherCard(string code)
  {
    var kind = EnumCode.Parse<GraphQuestionKind>(code);
    var response = BoardInsights.ToResponse(Plan(), new GraphQuestion<Guid>(kind, _card.Id, _other.Id, 0.4, 2, 3));

    Assert.Equal(code, response.Kind);
    Assert.Equal("Docs", response.Title);
    Assert.Null(response.DependsOnCardId);
    Assert.Null(response.DependsOnTitle);
    Assert.Null(response.Probability);
    Assert.Null(response.ShiftDays);
    Assert.Equal(2, response.MarginDaysSaved);
  }

  [Fact]
  public void Question_AboutADependency_NamesTheOtherCardHowLikelyAndHowFar()
  {
    var response = BoardInsights.ToResponse(
      Plan(),
      new GraphQuestion<Guid>(GraphQuestionKind.Dependency, _card.Id, _other.Id, 0.4, 2, 3));

    Assert.Equal("DEPENDENCY", response.Kind);
    Assert.Equal((_other.Id, "API"), (response.DependsOnCardId, response.DependsOnTitle));
    Assert.Equal(0.4, response.Probability);
    Assert.Equal(3, response.ShiftDays);
  }

  private BoardPlan Plan() => BoardPlans.Build(PlanningBoards.Board(_card, _other), [], [_ada], PlanningBoards.Now);

  private GraphAction<Guid> Action(GraphActionKind kind, int droppedCount) =>
    new(kind, _card.Id, 0, 0.3, 0.7, 10, 6, 0, droppedCount, 0);
}
