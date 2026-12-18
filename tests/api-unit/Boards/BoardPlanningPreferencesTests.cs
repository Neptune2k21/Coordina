using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Contracts;
using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Unit.Tests.Boards;

public sealed class BoardPlanningPreferencesTests
{
  private readonly Guid _userId = Guid.NewGuid();

  [Fact]
  public void Parse_WithNothingSet_PrefersAssignedWorkAndIncludesUnassigned()
  {
    var preferences = Parse(new BoardPlanningRequest());

    Assert.Equal(new BoardPlanningPreferences(_userId, null, null, true, true), preferences);
  }

  [Fact]
  public void Parse_ReadsTheSizeLimitAndTheSwitches()
  {
    var preferences = Parse(new BoardPlanningRequest("M", null, false, false));

    Assert.Equal(CardSize.M, preferences.MaxSize);
    Assert.False(preferences.PreferAssigned);
    Assert.False(preferences.IncludeUnassigned);
  }

  [Theory]
  [InlineData("#backend", "backend")]
  [InlineData("  Front   end ", "Front-end")]
  [InlineData("#", null)]
  [InlineData("   ", null)]
  public void Parse_NormalizesTheContext(string context, string? expected)
  {
    Assert.Equal(expected, Parse(new BoardPlanningRequest(Context: context)).Context);
  }

  [Fact]
  public void Parse_ContextPastTheLimit_IsRejected()
  {
    var atLimit = BoardPlanningPreferences.Parse(new BoardPlanningRequest(Context: $"#{new string('a', 32)}"), _userId);
    var pastLimit = BoardPlanningPreferences.Parse(new BoardPlanningRequest(Context: new string('a', 33)), _userId);

    Assert.True(atLimit.IsSuccess);
    Assert.Equal(ErrorKind.Validation, pastLimit.Error?.Kind);
    Assert.True(pastLimit.Error?.Fields.ContainsKey("Context"));
  }

  [Fact]
  public void Parse_UnknownSize_IsRejected()
  {
    var result = BoardPlanningPreferences.Parse(new BoardPlanningRequest("HUGE"), _userId);

    Assert.True(result.Error?.Fields.ContainsKey("MaxSize"));
  }

  [Theory]
  [InlineData("Front-end")]
  [InlineData("#front end")]
  [InlineData("FRONT-END")]
  public void MatchesContext_IgnoresCaseHashAndSpacing(string label)
  {
    var preferences = Parse(new BoardPlanningRequest(Context: "front-end"));

    Assert.True(preferences.MatchesContext(["api", label]));
  }

  [Fact]
  public void MatchesContext_WithoutAContext_MatchesNothing()
  {
    var preferences = Parse(new BoardPlanningRequest());

    Assert.False(preferences.MatchesContext(["api"]));
  }

  private BoardPlanningPreferences Parse(BoardPlanningRequest request)
  {
    var result = BoardPlanningPreferences.Parse(request, _userId);

    Assert.True(result.IsSuccess);
    return result.Value;
  }
}
