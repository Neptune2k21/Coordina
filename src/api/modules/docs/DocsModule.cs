using Coordina.Api.Core.Modules;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Infrastructure;
using Coordina.Api.Modules.Workspaces.Application;

namespace Coordina.Api.Modules.Docs;

internal sealed class DocsModule : IModule
{
  /// <summary>Whether the server scans waiting files and removes unused ones in the background; on by default.</summary>
  public const string UpkeepSetting = "Storage:Upkeep";

  public void AddServices(
    IServiceCollection services,
    IConfiguration configuration)
  {
    services.AddScoped<IDocPageStore, PostgresDocPageStore>();
    services.AddScoped<IDocPageService, DocPageService>();
    services.AddScoped<IDocTreeService, DocTreeService>();
    services.AddScoped<IDocSharingService, DocSharingService>();
    services.AddScoped<IDocReferenceStore, PostgresDocReferenceStore>();
    services.AddScoped<IDocBacklinkService, DocBacklinkService>();
    services.AddScoped<IDocFinder, DocFinder>();
    services.AddScoped<IDocSearchStore, PostgresDocSearchStore>();
    services.AddScoped<IDocSearchService, DocSearchService>();
    services.AddScoped<IDocFileStore, PostgresDocFileStore>();
    services.AddScoped<IDocFileService, DocFileService>();
    services.AddScoped<DocFileSweeper>();
    services.AddScoped<DocFileScans>();
    services.AddScoped<DocContextLoader>();
    services.AddScoped<IWorkspaceDepartureHandler, DocGrantRemoval>();

    // Tests do it when they mean to, on databases that come and go.
    if (configuration.GetValue(UpkeepSetting, true))
    {
      services.AddHostedService<DocFileUpkeepWorker>();
    }
  }

  public void MapEndpoints(IEndpointRouteBuilder endpoints) =>
    endpoints.MapDocsEndpoints();
}
