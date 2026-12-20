using Coordina.Api.Core.Modules;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Infrastructure;
using Coordina.Api.Modules.Workspaces.Application;

namespace Coordina.Api.Modules.Docs;

internal sealed class DocsModule : IModule
{
  public void AddServices(
    IServiceCollection services,
    IConfiguration configuration)
  {
    services.AddScoped<IDocPageStore, PostgresDocPageStore>();
    services.AddScoped<IDocPageService, DocPageService>();
    services.AddScoped<IDocTreeService, DocTreeService>();
    services.AddScoped<IDocSharingService, DocSharingService>();
    services.AddScoped<DocContextLoader>();
    services.AddScoped<IWorkspaceDepartureHandler, DocGrantRemoval>();
  }

  public void MapEndpoints(IEndpointRouteBuilder endpoints) =>
    endpoints.MapDocsEndpoints();
}
