namespace Coordina.Api.Integration.Tests.Support;

// Wire contracts as the web client sees them. They are declared here, not
// borrowed from the API, so a renamed or retyped JSON field breaks a test
// instead of silently breaking the frontend.
// quality-ignore CQ1101: one file holds the whole wire contract, so a reviewer sees every field the web client relies on.
public sealed record AuthResponse(
  string AccessToken,
  DateTimeOffset ExpiresAt,
  CurrentUserResponse User);

public sealed record CurrentUserResponse(
  string Id,
  string Email,
  string Name);

public sealed record WorkspaceResponse(
  string Id,
  string Name,
  string Role,
  DateTimeOffset CreatedAt);

public sealed record WorkspaceMemberResponse(
  string UserId,
  string? Name,
  string? Email,
  string Role,
  DateTimeOffset JoinedAt);

public sealed record CreateWorkspaceInviteResponse(
  string Code,
  DateTimeOffset ExpiresAt);

public sealed record ProjectResponse(
  string Id,
  string Name,
  string? Description,
  string Key,
  string? Icon,
  string? Color,
  string WorkspaceId,
  string ProjectOwnerId,
  string? ProjectOwnerName,
  string Status,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt,
  DateTimeOffset? ArchivedAt);

public sealed record BoardTemplateResponse(
  string Id,
  string Name,
  string Summary,
  IReadOnlyCollection<BoardTemplateListResponse> Lists);

public sealed record BoardTemplateListResponse(
  string Title,
  string TaskStatus,
  IReadOnlyCollection<BoardTemplateCardResponse> Cards);

public sealed record BoardTemplateCardResponse(
  string Key,
  string Title,
  string Description,
  string Priority,
  string Size,
  int? DueInDays,
  IReadOnlyCollection<string> Labels,
  IReadOnlyCollection<string> Subtasks,
  IReadOnlyCollection<string> DependsOn);

public sealed record BoardResponse(
  string Id,
  string ProjectId,
  string Name,
  string Template,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt,
  IReadOnlyCollection<BoardListResponse> Lists);

public sealed record BoardListResponse(
  string Id,
  string BoardId,
  string Title,
  int Position,
  string TaskStatus,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt,
  IReadOnlyCollection<BoardCardResponse> Cards);

public sealed record BoardCardResponse(
  string Id,
  string BoardId,
  string ListId,
  string Identifier,
  string Title,
  string? Description,
  string? Priority,
  DateOnly? DueDate,
  string? Size,
  DateOnly? MilestoneDate,
  IReadOnlyCollection<string> Labels,
  bool IsCompleted,
  DateTimeOffset? CompletedAt,
  BoardCardUserResponse? CompletedBy,
  int Position,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt,
  IReadOnlyCollection<BoardCardAssigneeResponse> Assignees,
  IReadOnlyCollection<BoardCardCommentResponse> Comments,
  IReadOnlyCollection<BoardCardSubtaskResponse> Subtasks,
  IReadOnlyCollection<BoardCardDependencyResponse> Dependencies);

public sealed record BoardCardUserResponse(
  string UserId,
  string? Name,
  string? Email);

public sealed record BoardCardAssigneeResponse(
  string UserId,
  string? Name,
  string? Email);

public sealed record BoardCardCommentResponse(
  string Id,
  string CardId,
  BoardCardUserResponse Author,
  string Body,
  DateTimeOffset CreatedAt,
  DateTimeOffset? EditedAt);

public sealed record BoardCardSubtaskResponse(
  string Id,
  string CardId,
  string Title,
  bool IsCompleted,
  DateTimeOffset? CompletedAt,
  BoardCardUserResponse? CompletedBy,
  int Position,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt);

public sealed record BoardCardDependencyResponse(
  string CardId,
  string Identifier,
  string Title,
  bool IsCompleted);

public sealed record BoardMilestoneResponse(
  string CardId,
  string Title,
  DateOnly TargetDate,
  string Status,
  DateOnly? ForecastDate,
  DateOnly? CommitDate,
  DateOnly? BestCaseDate,
  DateOnly? WorstCaseDate,
  DateOnly? UnlimitedTeamDate,
  double? OnTime,
  int? SlipDays,
  int OpenCardCount,
  int UnsizedCardCount,
  IReadOnlyCollection<BoardMilestoneDriverResponse> Drivers);

public sealed record BoardPlanResponse(
  string BoardId,
  DateOnly Today,
  IReadOnlyCollection<BoardMilestoneResponse> Milestones,
  IReadOnlyCollection<BoardPlannedCardResponse> Cards,
  BoardPlanAssumptionsResponse Assumptions);

public sealed record BoardPlannedCardResponse(
  string CardId,
  string Title,
  int Order,
  string? UserId,
  DateOnly Start,
  DateOnly Finish,
  bool IsInProgress,
  double ElapsedHours,
  IReadOnlyCollection<string> MilestoneIds);

public sealed record BoardPlanAssumptionsResponse(
  int RunCount,
  double FocusHoursPerDay,
  int LearnedFromCards,
  double NewCardsPerCompletedCard);

public sealed record BoardMilestoneActionResponse(
  string Kind,
  string? CardId,
  string? Title,
  string? UserId,
  int AlsoRemoved,
  double OnTimeBefore,
  double OnTimeAfter,
  DateOnly CommitDateBefore,
  DateOnly CommitDateAfter,
  double OthersDelayDays,
  double ValueLost);

public sealed record BoardMilestoneQuestionsResponse(
  string MilestoneId,
  double MarginDays,
  IReadOnlyCollection<BoardMilestoneQuestionResponse> Questions);

public sealed record BoardMilestoneQuestionResponse(
  string Kind,
  string CardId,
  string Title,
  string? DependsOnCardId,
  string? DependsOnTitle,
  double? Probability,
  double? ShiftDays,
  double MarginDaysSaved);

public sealed record BoardWhatIfResponse(
  IReadOnlyCollection<BoardMilestoneResponse> Before,
  IReadOnlyCollection<BoardMilestoneResponse> After);

public sealed record BoardLearningResponse(
  BoardDurationRatioResponse Team,
  IReadOnlyCollection<BoardDurationRatioResponse> Sizes,
  IReadOnlyCollection<BoardDurationRatioResponse> Labels,
  double NewCardsPerCompletedCard,
  BoardCardAccuracyResponse? Cards,
  BoardMilestoneAccuracyResponse? Milestones);

public sealed record BoardDurationRatioResponse(
  string? Name,
  double Low,
  double Median,
  double High,
  int CardCount);

public sealed record BoardCardAccuracyResponse(int CardCount, double WithinHalf, double WithinCommit);

public sealed record BoardMilestoneAccuracyResponse(
  int MilestoneCount,
  int SnapshotCount,
  double ForecastMet,
  double CommitMet,
  double MeanSlipDays);

public sealed record BoardEventPageResponse(
  IReadOnlyCollection<BoardCardEventResponse> Events,
  long? NextAfter);

public sealed record BoardCardEventResponse(
  long Id,
  string CardId,
  string Kind,
  string? From,
  string? To,
  DateTimeOffset OccurredAt);

public sealed record BoardMilestoneScopeResponse(
  string MilestoneId,
  DateOnly TargetDate,
  double OnTimeBefore,
  double OnTimeAfter,
  DateOnly ForecastDate,
  DateOnly CommitDate,
  IReadOnlyCollection<BoardMilestoneCutResponse> Cuts);

public sealed record BoardMilestoneCutResponse(
  string CardId,
  string Title,
  IReadOnlyCollection<BoardMilestoneCutCardResponse> AlsoRemoved);

public sealed record BoardMilestoneCutCardResponse(string CardId, string Title);

public sealed record BoardMilestoneStaffingResponse(
  string MilestoneId,
  DateOnly TargetDate,
  DateOnly ForecastDateBefore,
  DateOnly CommitDateBefore,
  DateOnly ForecastDateAfter,
  DateOnly CommitDateAfter,
  double OthersDelayDays,
  IReadOnlyCollection<BoardCardAssigneeResponse> People,
  IReadOnlyCollection<BoardMilestoneStaffChangeResponse> Changes);

public sealed record BoardMilestoneStaffChangeResponse(
  string CardId,
  string Title,
  IReadOnlyCollection<BoardCardAssigneeResponse> From,
  BoardCardAssigneeResponse To,
  DateOnly StartBefore,
  DateOnly StartAfter,
  IReadOnlyCollection<string> MatchingLabels);

public sealed record BoardMilestoneDriverResponse(
  string CardId,
  string Title,
  double Criticality,
  double Sensitivity);

public sealed record BoardGraphResponse(
  string BoardId,
  bool IsAcyclic,
  string? MaxSize,
  string? Context,
  IReadOnlyCollection<BoardGraphCardResponse> ReadyCards,
  IReadOnlyCollection<BoardGraphCardResponse> UnblockedCards,
  IReadOnlyCollection<BoardGraphCardResponse> DependencyOrder,
  IReadOnlyCollection<BoardGraphCardResponse> CriticalPath,
  IReadOnlyCollection<BoardGraphCardResponse> NextCards,
  IReadOnlyCollection<BoardGraphPlanItemResponse> PlanItems);

public sealed record BoardGraphCardResponse(
  string Id,
  string ListId,
  string Identifier,
  string Title,
  bool IsCompleted,
  int DependencyCount,
  int DependentCount,
  int DependencyDepth,
  int DependentDepth,
  int TransitiveDependentCount,
  bool IsCriticalPath);

public sealed record BoardGraphPlanItemResponse(
  BoardGraphCardResponse Card,
  int Score,
  bool IsActionable,
  int BlockerCount,
  string? Size,
  bool FitsMaxSize,
  bool IsAssignedToMe,
  bool IsContextMatch,
  bool IsInProgress,
  bool IsShortestAlternative,
  IReadOnlyCollection<string> Reasons);

public sealed record BoardCardDependencyAnalysisResponse(
  string CardId,
  bool IsStructurallyReady,
  bool IsUnblocked,
  bool IsOnCriticalPath,
  int DependencyDepth,
  int DependentDepth,
  int TransitiveDependentCount,
  IReadOnlyCollection<BoardGraphCardResponse> BlockingDependencies,
  IReadOnlyCollection<BoardGraphCardResponse> SuggestedDependencies,
  IReadOnlyCollection<BoardGraphCardResponse> ImpactedDependents,
  IReadOnlyCollection<BoardGraphCardResponse> DirectlyUnlockedDependents);

public sealed record MyWorkResponse(
  string WorkspaceId,
  IReadOnlyCollection<MyWorkMilestoneResponse> Milestones,
  IReadOnlyCollection<MyWorkItemResponse> Now,
  IReadOnlyCollection<MyWorkItemResponse> Next,
  int NextTotal,
  IReadOnlyCollection<MyWorkItemResponse> Blocked);

public sealed record MyWorkMilestoneResponse(
  MyWorkProjectResponse Project,
  string BoardId,
  BoardMilestoneResponse Milestone);

public sealed record MyWorkItemResponse(
  MyWorkProjectResponse Project,
  string BoardId,
  DateOnly? DueDate,
  bool IsUnassigned,
  BoardGraphPlanItemResponse Plan);

public sealed record MyWorkProjectResponse(
  string Id,
  string Name,
  string? Key,
  string? Icon,
  string? Color);
