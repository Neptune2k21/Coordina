namespace Coordina.Api.Modules.Workspaces.Domain;

internal sealed record Workspace(
  Guid Id,
  string Name,
  DateTimeOffset CreatedAt,
  WorkspaceRole CurrentUserRole);
