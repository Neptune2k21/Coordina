namespace Coordina.Api.Modules.Boards.Domain;

internal sealed record ProjectBoardCard(
  Guid Id,
  Guid BoardId,
  Guid ListId,
  Guid ProjectId,
  Guid WorkspaceId,
  CardIdentifier Identifier,
  string Title,
  string? Description,
  BoardCardPriority? Priority,
  DateOnly? DueDate,
  CardSize? Size,
  DateOnly? MilestoneDate,
  IReadOnlyCollection<string> Labels,
  bool IsCompleted,
  DateTimeOffset? CompletedAt,
  ProjectBoardCardUser? CompletedBy,
  int Position,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt,
  IReadOnlyCollection<ProjectBoardCardAssignee> Assignees,
  IReadOnlyCollection<ProjectBoardCardComment> Comments,
  IReadOnlyCollection<ProjectBoardCardSubtask> Subtasks,
  IReadOnlyCollection<ProjectBoardCardDependency> Dependencies);

internal sealed record ProjectBoardCardUser(
  Guid UserId,
  string? Name,
  string? Email);

internal sealed record ProjectBoardCardComment(
  Guid Id,
  Guid CardId,
  ProjectBoardCardUser Author,
  string Body,
  DateTimeOffset CreatedAt,
  DateTimeOffset? EditedAt);

internal sealed record ProjectBoardCardSubtask(
  Guid Id,
  Guid CardId,
  string Title,
  bool IsCompleted,
  DateTimeOffset? CompletedAt,
  ProjectBoardCardUser? CompletedBy,
  int Position,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt);

internal sealed record ProjectBoardCardDependency(
  Guid CardId,
  CardIdentifier Identifier,
  string Title,
  bool IsCompleted);
