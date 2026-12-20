namespace Coordina.Api.Integration.Tests.Support;

/// <summary>
/// A user who owns a workspace with a project, and the documents requests tests
/// make. Requests go to <see cref="DocsPath"/> as the owner unless a token is given.
/// </summary>
public sealed class DocScope
{
  private readonly ApiTestClient _api;

  private readonly ProjectScope _project;

  private DocScope(ApiTestClient api, ProjectScope project)
  {
    _api = api;
    _project = project;
  }

  public AuthResponse Owner => _project.Owner;

  public WorkspaceResponse Workspace => _project.Workspace;

  public ProjectResponse Project => _project.Project;

  public string DocsPath => $"{_project.ProjectPath}/docs";

  public static async Task<DocScope> CreateAsync(ApiTestClient api) =>
    new(api, await ProjectScope.CreateAsync(api, "Docs"));

  public Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body = null, string? token = null) =>
    _api.SendAsync(method, $"{DocsPath}{path}", token ?? Owner.AccessToken, body);

  public Task<T> SendForAsync<T>(HttpMethod method, string path, object? body = null, string? token = null) =>
    _api.SendForAsync<T>(method, $"{DocsPath}{path}", token ?? Owner.AccessToken, body);

  public async Task<DocPageSummaryResponse> CreateAsync(
    string title,
    string? parentId = null,
    string kind = "PAGE",
    int? position = null,
    string? access = null,
    string? token = null) =>
    (await SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { title, parentId, kind, position, access }, token)).Page;

  public Task<DocTreeResponse> TreeAsync(string? token = null) =>
    SendForAsync<DocTreeResponse>(HttpMethod.Get, "", token: token);

  /// <summary>The titles a user sees in the tree, in tree order.</summary>
  public async Task<string[]> VisibleTitlesAsync(string token) =>
    [.. (await TreeAsync(token)).Pages.Select(page => page.Title)];

  public Task<DocSharingResponse> ShareAsync(string pageId, string access, object[]? people = null, string? token = null) =>
    SendForAsync<DocSharingResponse>(HttpMethod.Put, $"/{pageId}/sharing", new { access, people = people ?? [] }, token);

  public Task<DocPageResponse> GetAsync(string pageId) =>
    SendForAsync<DocPageResponse>(HttpMethod.Get, $"/{pageId}");

  public Task<DocPageSummaryResponse[]> TrashAsync() =>
    SendForAsync<DocPageSummaryResponse[]>(HttpMethod.Get, "/trash");

  /// <summary>The titles under a parent (the top level by default), in order.</summary>
  public async Task<string[]> TitlesUnderAsync(string? parentId = null) =>
    [.. (await TreeAsync()).Pages
      .Where(page => page.ParentId == parentId)
      .OrderBy(page => page.Position)
      .Select(page => page.Title)];
}
