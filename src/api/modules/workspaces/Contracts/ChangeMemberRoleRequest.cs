using Coordina.Api.Modules.Workspaces.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Workspaces.Contracts;

internal sealed record ChangeMemberRoleRequest(
  [property: EnumCodes<WorkspaceRole>] string Role);
