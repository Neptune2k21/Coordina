using Coordina.Api.Core.Modules;
using Coordina.Api.Modules.Search.Application;

namespace Coordina.Api.Modules.Search;

/// <summary>Finding things across a workspace, whichever module they belong to.</summary>
internal sealed class SearchModule : IModule
{
  public void AddServices(IServiceCollection services, IConfiguration configuration) =>
    services.AddScoped<INameSearchService, NameSearchService>();

  public void MapEndpoints(IEndpointRouteBuilder endpoints) =>
    endpoints.MapSearchEndpoints();
}
