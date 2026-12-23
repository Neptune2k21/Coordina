using Coordina.Api.Core.Http;
using Coordina.Api.Core.Security;
using Coordina.Api.Modules.Search.Application;
using Coordina.Api.Modules.Search.Contracts;

namespace Coordina.Api.Modules.Search;

internal static class SearchEndpoints
{
  public static IEndpointRouteBuilder MapSearchEndpoints(this IEndpointRouteBuilder app)
  {
    var group = app.MapApiGroup("/workspaces/{workspaceId:guid}/search", "Search");

    group.MapGet("/names", FindNames)
      .Produces<IReadOnlyList<NameHitResponse>>(StatusCodes.Status200OK)
      .WithSummary("Find things by name")
      .WithDescription("The projects, milestones, pages and cards of a workspace whose name matches `query`, the closest first, six of each at most. Capitals, accents and the order of the words do not matter, and a typo is forgiven when nothing matches as typed. `projectId` is the project the user is in: at equal closeness, what is in it comes first. Pages the user cannot see and archived projects are left out. Without a query, the pages the user opened last.");

    return app;
  }

  private static async Task<IResult> FindNames(
    Guid workspaceId,
    string? query,
    Guid? projectId,
    CurrentUser user,
    INameSearchService names,
    CancellationToken cancellationToken) =>
    (await names.FindAsync(workspaceId, query, projectId, user.Id, cancellationToken)).ToOkResult();
}
