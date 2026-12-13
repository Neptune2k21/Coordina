namespace Coordina.Api.Modules.Boards.Domain;

internal sealed record ProjectBoardCardAssignee(
  Guid UserId,
  string? Name,
  string? Email);
