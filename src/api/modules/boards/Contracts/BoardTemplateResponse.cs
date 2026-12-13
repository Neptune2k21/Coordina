using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record BoardTemplateResponse(
  [property: EnumCodes<BoardTemplate>] string Id,
  string Name,
  string Summary,
  IReadOnlyCollection<BoardTemplateListResponse> Lists);

internal sealed record BoardTemplateListResponse(
  string Title,
  [property: EnumCodes<BoardTaskStatus>] string TaskStatus,
  IReadOnlyCollection<BoardTemplateCardResponse> Cards);

internal sealed record BoardTemplateCardResponse(
  string Key,
  string Title,
  string Description,
  [property: EnumCodes<BoardCardPriority>] string Priority,
  [property: EnumCodes<CardSize>] string Size,
  int? DueInDays,
  IReadOnlyCollection<string> Labels,
  IReadOnlyCollection<string> Subtasks,
  IReadOnlyCollection<string> DependsOn);
