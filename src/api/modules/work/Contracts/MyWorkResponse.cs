using Coordina.Api.Modules.Boards.Contracts;

namespace Coordina.Api.Modules.Work.Contracts;

/// <summary>
/// The signed-in user's work across a workspace's projects, ranked by the
/// same planning score as each board's planning view, and the next open
/// milestone of each project with its forecast, soonest target first.
/// </summary>
internal sealed record MyWorkResponse(
  Guid WorkspaceId,
  IReadOnlyCollection<MyWorkMilestoneResponse> Milestones,
  IReadOnlyCollection<MyWorkItemResponse> Now,
  IReadOnlyCollection<MyWorkItemResponse> Next,
  int NextTotal,
  IReadOnlyCollection<MyWorkItemResponse> Blocked);

/// <summary>A project's next open milestone, forecast as on its board.</summary>
internal sealed record MyWorkMilestoneResponse(
  MyWorkProjectResponse Project,
  Guid BoardId,
  BoardMilestoneResponse Milestone);

/// <summary>A card to work on, where it lives and why it is ranked there.</summary>
internal sealed record MyWorkItemResponse(
  MyWorkProjectResponse Project,
  Guid BoardId,
  DateOnly? DueDate,
  bool IsUnassigned,
  BoardGraphPlanItemResponse Plan);

internal sealed record MyWorkProjectResponse(
  Guid Id,
  string Name,
  string? Key,
  string? Icon,
  string? Color);
