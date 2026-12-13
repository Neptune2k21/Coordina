namespace Coordina.Api.Modules.Workspaces.Domain;

internal sealed record WorkspaceInvite(
  Guid Id,
  Guid WorkspaceId,
  DateTimeOffset ExpiresAt,
  DateTimeOffset? ConsumedAt);
