namespace Coordina.Api.Modules.Boards.Domain;

/// <summary>A card as a list of names shows it: where it is and how far along.</summary>
internal sealed record NamedCard(
  Guid Id,
  Guid ProjectId,
  CardIdentifier Identifier,
  string Title,
  string ListTitle,
  BoardTaskStatus TaskStatus,
  bool IsCompleted,
  DateOnly? MilestoneDate);
