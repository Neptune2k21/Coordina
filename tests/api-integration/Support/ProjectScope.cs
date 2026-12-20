namespace Coordina.Api.Integration.Tests.Support;

/// <summary>
/// A user who owns a workspace with one project: the starting point of the
/// scopes of modules that live inside a project, such as boards and documents.
/// </summary>
public sealed record ProjectScope(AuthResponse Owner, WorkspaceResponse Workspace, ProjectResponse Project)
{
  public string ProjectPath => $"/workspaces/{Workspace.Id}/projects/{Project.Id}";

  public static async Task<ProjectScope> CreateAsync(ApiTestClient api, string module)
  {
    ArgumentNullException.ThrowIfNull(api);

    var owner = await api.RegisterAsync($"{module} Owner");
    var workspace = await api.CreateWorkspaceAsync(owner.AccessToken, $"{module} Team");
    var project = await api.CreateProjectAsync(owner.AccessToken, workspace.Id, module);

    return new ProjectScope(owner, workspace, project);
  }
}
