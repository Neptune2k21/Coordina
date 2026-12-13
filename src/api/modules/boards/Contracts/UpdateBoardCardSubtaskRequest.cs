namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record UpdateBoardCardSubtaskRequest(
  string? Title,
  bool? IsCompleted);
