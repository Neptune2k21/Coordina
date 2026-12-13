using Coordina.Api.Core.Modules;
using Coordina.Api.Modules.Projects.Application;
using Coordina.Api.Modules.Projects.Infrastructure;
using Coordina.Api.Modules.Workspaces.Application;

namespace Coordina.Api.Modules.Projects;

internal sealed class ProjectsModule : IModule
{
  public void AddServices(
    IServiceCollection services,
    IConfiguration configuration)
  {
    services.AddScoped<IProjectStore, PostgresProjectStore>();
    services.AddScoped<IProjectService, ProjectService>();
    services.AddScoped<IProjectAccessGuard, ProjectAccessGuard>();
    services.AddScoped<IWorkspaceDepartureHandler, ProjectOwnerSuccession>();
  }

  public void MapEndpoints(IEndpointRouteBuilder endpoints) =>
    endpoints.MapProjectsEndpoints();
}
