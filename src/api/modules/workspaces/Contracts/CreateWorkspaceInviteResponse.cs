namespace Coordina.Api.Modules.Workspaces.Contracts;

internal sealed record CreateWorkspaceInviteResponse(
  string Code,
  DateTimeOffset ExpiresAt);
