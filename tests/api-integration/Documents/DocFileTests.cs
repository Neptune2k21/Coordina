using System.Net;
using System.Net.Http.Json;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

public sealed class DocFileTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private static readonly byte[] Png = DocScope.Png;

  [Fact]
  public async Task AnImage_IsStoredAndSentBackInline()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var uploaded = await docs.UploadAsync(page.Id, Png, "screens/../mockup.png", "image/png");
    var file = await uploaded.Content.ReadFromJsonAsync<DocFileResponse>();
    using var download = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file!.Id}");

    Assert.Equal(HttpStatusCode.Created, uploaded.StatusCode);
    Assert.Equal("mockup.png", file.Name);
    Assert.True(file.IsImage);
    Assert.Equal(Png.Length, file.Size);
    Assert.Equal("image/png", download.Content.Headers.ContentType?.MediaType);
    Assert.Null(download.Content.Headers.ContentDisposition);
    Assert.Equal("nosniff", download.Headers.GetValues("X-Content-Type-Options").Single());
    Assert.Equal("default-src 'none'; sandbox", download.Headers.GetValues("Content-Security-Policy").Single());
    Assert.Equal(Png, await download.Content.ReadAsByteArrayAsync());
  }

  [Fact]
  public async Task AnyOtherFile_DownloadsAndIsNeverServedAsAPage()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var uploaded = await docs.UploadAsync(page.Id, "<script>alert(1)</script>"u8.ToArray(), "trap.html", "text/html");
    var file = await uploaded.Content.ReadFromJsonAsync<DocFileResponse>();
    using var download = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file!.Id}");

    Assert.False(file.IsImage);
    Assert.Equal("application/octet-stream", download.Content.Headers.ContentType?.MediaType);
    Assert.Equal("attachment", download.Content.Headers.ContentDisposition?.DispositionType);
  }

  [Theory]
  [InlineData(ApiTestApplicationFactory.MaxFileBytes, true)]
  [InlineData(ApiTestApplicationFactory.MaxFileBytes + 1, false)]
  [InlineData(0, false)]
  public async Task Files_HoldUpToTheConfiguredSize(long size, bool withinLimit)
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var response = await docs.UploadAsync(page.Id, new byte[size], "data.bin", "application/octet-stream");

    await ApiAssert.WithinLimitAsync(response, withinLimit, "File");
  }

  [Fact]
  public async Task Files_FollowThePagesPermissions()
  {
    var docs = await DocScope.CreateAsync(Api);
    var reader = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Reader");
    var stranger = await Api.RegisterAsync("Stranger");
    var guide = await docs.CreateAsync("Guide", access: "PROJECT_VIEW");
    var secret = await docs.CreateAsync("Secret", access: "INVITED_ONLY");
    using var uploaded = await docs.UploadAsync(guide.Id, Png, "a.png", "image/png");
    var file = await uploaded.Content.ReadFromJsonAsync<DocFileResponse>();

    using var readerDownload = await docs.SendAsync(HttpMethod.Get, $"/{guide.Id}/files/{file!.Id}", token: reader.AccessToken);
    using var readerUpload = await docs.UploadAsync(guide.Id, Png, "b.png", "image/png", reader.AccessToken);
    using var strangerDownload = await docs.SendAsync(HttpMethod.Get, $"/{guide.Id}/files/{file.Id}", token: stranger.AccessToken);
    using var hiddenUpload = await docs.UploadAsync(secret.Id, Png, "c.png", "image/png", reader.AccessToken);
    using var otherPage = await docs.SendAsync(HttpMethod.Get, $"/{secret.Id}/files/{file.Id}");

    Assert.Equal(HttpStatusCode.OK, readerDownload.StatusCode);
    Assert.Equal(HttpStatusCode.Forbidden, readerUpload.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, strangerDownload.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, hiddenUpload.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, otherPage.StatusCode);
  }

  [Fact]
  public async Task ACover_IsAGradientOrAnImageOfThePage()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    var other = await docs.CreateAsync("Other");
    var image = await (await docs.UploadAsync(page.Id, Png, "cover.png", "image/png")).Content.ReadFromJsonAsync<DocFileResponse>();
    var pdf = await (await docs.UploadAsync(page.Id, [1, 2, 3], "brief.pdf", "application/pdf")).Content.ReadFromJsonAsync<DocFileResponse>();
    var foreign = await (await docs.UploadAsync(other.Id, Png, "x.png", "image/png")).Content.ReadFromJsonAsync<DocFileResponse>();

    var gradient = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Id}", new { cover = "gradient:dusk" });
    var photo = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{image!.Id}" });
    using var notImage = await docs.SendAsync(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{pdf!.Id}" });
    using var otherPages = await docs.SendAsync(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{foreign!.Id}" });
    using var unknown = await docs.SendAsync(HttpMethod.Patch, $"/{page.Id}", new { cover = "gradient:neon" });
    var removed = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Id}", new { cover = "" });

    Assert.Equal("gradient:dusk", gradient.Cover);
    Assert.Equal($"file:{image.Id}", photo.Cover);
    await ApiAssert.ValidationErrorAsync(notImage, "Cover");
    await ApiAssert.ValidationErrorAsync(otherPages, "Cover");
    await ApiAssert.ValidationErrorAsync(unknown, "Cover");
    Assert.Null(removed.Cover);
  }
}
