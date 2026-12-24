using System.Net.Http.Json;

namespace Coordina.Api.Integration.Tests.Support;

/// <summary>
/// A user who owns a workspace with a project, and the documents requests tests
/// make. Requests go to <see cref="DocsPath"/> as the owner unless a token is given.
/// </summary>
public sealed class DocScope
{
  /// <summary>A PNG image of one green pixel.</summary>
  public static readonly byte[] Png = Convert.FromBase64String(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

  /// <summary>
  /// The EICAR test file, harmless but known to every antivirus. In two parts,
  /// so none of them takes this source file for a virus.
  /// </summary>
  public static readonly byte[] Virus =
    [.. "X5O!P%@AP[4\\PZX54(P^)7CC)7}$"u8, .. "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"u8];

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

  /// <summary>Creates a page that holds these nodes.</summary>
  public async Task<DocPageSummaryResponse> WriteAsync(string title, params object[] nodes)
  {
    var page = await CreateAsync(title);
    using var saved = await SaveAsync(page.Id, nodes);
    saved.EnsureSuccessStatusCode();
    return page;
  }

  public Task<DocSearchHitResponse[]> SearchAsync(string query, string? token = null) =>
    SendForAsync<DocSearchHitResponse[]>(HttpMethod.Get, $"/search?query={Uri.EscapeDataString(query)}", token: token);

  public Task<DocPageSummaryResponse[]> TrashAsync() =>
    SendForAsync<DocPageSummaryResponse[]>(HttpMethod.Get, "/trash");

  /// <summary>Adds a small file to a page, by default a PNG image.</summary>
  public async Task<DocFileResponse> AddFileAsync(string pageId, string name = "mockup.png", byte[]? bytes = null)
  {
    using var response = await UploadAsync(pageId, bytes ?? Png, name, "image/png");
    response.EnsureSuccessStatusCode();
    return (await response.Content.ReadFromJsonAsync<DocFileResponse>())!;
  }

  /// <summary>Saves a new page's document, holding these nodes.</summary>
  public Task<HttpResponseMessage> SaveAsync(string pageId, params object[] nodes) =>
    SaveAsync(pageId, 1, nodes);

  public Task<HttpResponseMessage> SaveAsync(string pageId, int baseRevision, object[] nodes) =>
    SendAsync(
      HttpMethod.Put,
      $"/{pageId}/content",
      new { content = new { type = "doc", content = nodes }, schemaVersion = 1, baseRevision });

  /// <summary>Uploads bytes to a page as a multipart form, as the browser does.</summary>
  public async Task<HttpResponseMessage> UploadAsync(
    string pageId,
    byte[] bytes,
    string name,
    string contentType,
    string? token = null)
  {
    using var form = new MultipartFormDataContent();
    var file = new ByteArrayContent(bytes);
    file.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(contentType);
    form.Add(file, "file", name);
    using var request = new HttpRequestMessage(HttpMethod.Post, $"{DocsPath}/{pageId}/files") { Content = form };
    request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token ?? Owner.AccessToken);
    return await _api.Http.SendAsync(request);
  }

  /// <summary>The titles under a parent (the top level by default), in order.</summary>
  public async Task<string[]> TitlesUnderAsync(string? parentId = null) =>
    [.. (await TreeAsync()).Pages
      .Where(page => page.ParentId == parentId)
      .OrderBy(page => page.Position)
      .Select(page => page.Title)];
}
