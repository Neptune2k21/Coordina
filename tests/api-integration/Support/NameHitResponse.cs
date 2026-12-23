namespace Coordina.Api.Integration.Tests.Support;

public sealed record NameHitResponse(
  string Kind,
  string Id,
  string Name,
  NameHitProjectResponse Project,
  string? Icon,
  string[] Path,
  NameHitCardResponse? Card);

public sealed record NameHitProjectResponse(string Id, string Key, string Name, string? Icon, string? Color);

public sealed record NameHitCardResponse(
  string Identifier,
  string ListTitle,
  string TaskStatus,
  bool IsCompleted,
  DateOnly? MilestoneDate);
