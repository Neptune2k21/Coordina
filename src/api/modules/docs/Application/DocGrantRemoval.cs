using Coordina.Api.Modules.Workspaces.Application;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Withdraws a departing member's page invitations, so rejoining later grants nothing back.</summary>
internal sealed class DocGrantRemoval(IDocPageStore pages) : IWorkspaceDepartureHandler
{
  public Task HandleAsync(WorkspaceDeparture departure, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(departure);

    return pages.RemoveGrantsAsync(departure.WorkspaceId, departure.UserId, cancellationToken);
  }
}
