using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Coordina.Api.Core.Storage;
using Coordina.Api.Integration.Tests.Support;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>What someone calling the API themselves cannot get past.</summary>
public sealed class DocFileSecurityTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task AFileClaimingToBeAnImage_IsOnlyEverADownload()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    var file = await docs.AddFileAsync(page.Id, "photo.png", "<script>alert(1)</script>"u8.ToArray());
    using var download = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file.Id}");
    using var cover = await docs.SendAsync(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{file.Id}" });

    Assert.False(file.IsImage);
    Assert.Equal("application/octet-stream", download.Content.Headers.ContentType?.MediaType);
    Assert.Equal("attachment", download.Content.Headers.ContentDisposition?.DispositionType);
    await ApiAssert.ValidationErrorAsync(cover, "Cover");
  }

  [Fact]
  public async Task ARequestFarPastTheLargestFile_IsNotRead()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var response = await docs.UploadAsync(
      page.Id,
      new byte[ApiTestApplicationFactory.MaxFileBytes * 2],
      "huge.bin",
      "application/octet-stream");

    Assert.False(response.IsSuccessStatusCode);
    Assert.InRange((int)response.StatusCode, 400, 499);
    Assert.False(Directory.Exists(Path.Combine(Factory.StoragePath, "docs", Guid.Parse(docs.Project.Id).ToString("N"))));
  }

  [Fact]
  public async Task ACachedFile_IsAskedForAgainAndRefusedOnceAccessIsLost()
  {
    var docs = await DocScope.CreateAsync(Api);
    var reader = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Reader");
    var page = await docs.CreateAsync("Spec");
    var file = await docs.AddFileAsync(page.Id);
    using var first = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file.Id}", token: reader.AccessToken);

    using var unchanged = await RevalidateAsync(first.Headers.ETag!);
    await docs.ShareAsync(page.Id, "INVITED_ONLY");
    using var refused = await RevalidateAsync(first.Headers.ETag!);

    Assert.True(first.Headers.CacheControl!.NoCache);
    Assert.True(first.Headers.CacheControl.Private);
    Assert.Equal(HttpStatusCode.NotModified, unchanged.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, refused.StatusCode);

    async Task<HttpResponseMessage> RevalidateAsync(EntityTagHeaderValue tag)
    {
      using var request = new HttpRequestMessage(HttpMethod.Get, $"{docs.DocsPath}/{page.Id}/files/{file.Id}");
      request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", reader.AccessToken);
      request.Headers.IfNoneMatch.Add(tag);
      return await Api.Http.SendAsync(request);
    }
  }

  [Fact]
  public async Task AProject_StoresUpToItsLimit()
  {
    var docs = await DocScope.CreateAsync(ClientWithStorage(maxProjectBytes: 30, maxUserBytes: 1000));
    var page = await docs.CreateAsync("Spec");
    await docs.AddFileAsync(page.Id, bytes: new byte[20]);

    using var over = await docs.UploadAsync(page.Id, new byte[11], "b.bin", "application/octet-stream");
    using var within = await docs.UploadAsync(page.Id, new byte[10], "c.bin", "application/octet-stream");

    Assert.Equal(HttpStatusCode.Conflict, over.StatusCode);
    Assert.Equal(HttpStatusCode.Created, within.StatusCode);
  }

  [Fact]
  public async Task AUser_StoresUpToTheirLimitAcrossProjects()
  {
    var api = ClientWithStorage(maxProjectBytes: 1000, maxUserBytes: 30);
    var docs = await DocScope.CreateAsync(api);
    var page = await docs.CreateAsync("Spec");
    var second = await api.CreateProjectAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Second");
    var secondDocs = $"/workspaces/{docs.Workspace.Id}/projects/{second.Id}/docs";
    var secondPage = await api.SendForAsync<DocPageResponse>(HttpMethod.Post, secondDocs, docs.Owner.AccessToken, new { title = "Other" });
    await docs.AddFileAsync(page.Id, bytes: new byte[20]);

    using var form = new MultipartFormDataContent { { new ByteArrayContent(new byte[11]), "file", "b.bin" } };
    using var request = new HttpRequestMessage(HttpMethod.Post, $"{secondDocs}/{secondPage.Page.Id}/files") { Content = form };
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", docs.Owner.AccessToken);
    using var over = await api.Http.SendAsync(request);

    Assert.Equal(HttpStatusCode.Conflict, over.StatusCode);
  }

  [Fact]
  public async Task Uploads_AreLimitedPerUser()
  {
    const int PermitLimit = 2;
    var api = new ApiTestClient(Factory
      .WithWebHostBuilder(builder => builder.UseSetting(
        "RateLimiting:Uploads:PermitLimit",
        PermitLimit.ToString(CultureInfo.InvariantCulture)))
      .CreateClient());
    var docs = await DocScope.CreateAsync(api);
    var member = await api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Member");
    var page = await docs.CreateAsync("Spec");

    for (var sent = 0; sent < PermitLimit; sent++)
    {
      await docs.AddFileAsync(page.Id);
    }

    using var past = await docs.UploadAsync(page.Id, DocScope.Png, "a.png", "image/png");
    using var someoneElse = await docs.UploadAsync(page.Id, DocScope.Png, "a.png", "image/png", member.AccessToken);

    Assert.Equal(HttpStatusCode.TooManyRequests, past.StatusCode);
    Assert.Equal(HttpStatusCode.Created, someoneElse.StatusCode);
  }

  [Theory]
  [InlineData("https://coordina.app", true)]
  [InlineData("javascript:alert(1)", false)]
  public async Task ADocument_IsSavedWithSafeLinksOnly(string href, bool isSafe)
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var saved = await docs.SaveAsync(page.Id, new
    {
      type = "paragraph",
      content = new[] { new { type = "text", text = "link", marks = new[] { new { type = "link", attrs = new { href } } } } }
    });

    await ApiAssert.WithinLimitAsync(saved, isSafe, "Content");
  }

  private ApiTestClient ClientWithStorage(long maxProjectBytes, long maxUserBytes) =>
    new(Factory
      .WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        services.Replace(ServiceDescriptor.Singleton(new FileStorageOptions
        {
          LocalPath = Factory.StoragePath,
          MaxProjectBytes = maxProjectBytes,
          MaxUserBytes = maxUserBytes
        }))))
      .CreateClient());
}
