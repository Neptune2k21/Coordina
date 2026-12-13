namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record CreateBoardCardRequest(
  string? Title,
  string? Description,
  string? Priority,
  DateOnly? DueDate,
  string[]? Labels,
  Guid[]? AssigneeIds,
  string? Size = null);
