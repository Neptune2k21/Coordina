using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record BoardCardResponse(
  Guid Id,
  Guid BoardId,
  Guid ListId,
  string Identifier,
  string Title,
  string? Description,
  [property: EnumCodes<BoardCardPriority>] string? Priority,
  DateOnly? DueDate,
  [property: EnumCodes<CardSize>] string? Size,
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

internal sealed record BoardCardUserResponse(
  Guid UserId,
  string? Name,
  string? Email);

internal sealed record BoardCardCommentResponse(
  Guid Id,
  Guid CardId,
  BoardCardUserResponse Author,
  string Body,
  DateTimeOffset CreatedAt,
  DateTimeOffset? EditedAt);

internal sealed record BoardCardSubtaskResponse(
  Guid Id,
  Guid CardId,
  string Title,
  bool IsCompleted,
  DateTimeOffset? CompletedAt,
  BoardCardUserResponse? CompletedBy,
  int Position,
  DateTimeOffset CreatedAt,
  DateTimeOffset UpdatedAt);

internal sealed record BoardCardDependencyResponse(
  Guid CardId,
  string Identifier,
  string Title,
  bool IsCompleted);
