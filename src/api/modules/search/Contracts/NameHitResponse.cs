using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Modules.Search.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Search.Contracts;

/// <summary>
/// Something found by its name. <c>Icon</c> and <c>Path</c> (the titles of the
/// pages above it, the top one first) are a page's; <c>Card</c> is a card's or
/// a milestone's.
/// </summary>
internal sealed record NameHitResponse(
  [property: EnumCodes<NameHitKind>] string Kind,
  Guid Id,
  string Name,
  NameHitProjectResponse Project,
  string? Icon,
  IReadOnlyList<string> Path,
  NameHitCardResponse? Card);

/// <summary>The project something is in, or the project found.</summary>
internal sealed record NameHitProjectResponse(
  Guid Id,
  string Key,
  string Name,
  string? Icon,
  string? Color);

internal sealed record NameHitCardResponse(
  string Identifier,
  string ListTitle,
  [property: EnumCodes<BoardTaskStatus>] string TaskStatus,
  bool IsCompleted,
  DateOnly? MilestoneDate);
