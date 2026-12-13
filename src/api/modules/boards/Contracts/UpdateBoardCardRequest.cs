namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record UpdateBoardCardRequest(
  string? Title,
  string? Description,
  string? Priority,
  DateOnly? DueDate,
  bool ClearDueDate,
  string[]? Labels,
  Guid[]? AssigneeIds,
  bool? IsCompleted,
  string? Size = null,
  bool ClearSize = false,
  DateOnly? MilestoneDate = null,
  bool ClearMilestoneDate = false);
