using System.Net;
using System.Net.Http.Json;
using Coordina.Api.Core.Scanning;
using Coordina.Api.Integration.Tests.Support;
using Coordina.Api.Modules.Docs.Application;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>Uploads against the real ClamAV engine (docker/compose.test.yml).</summary>
public sealed class DocFileScanTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task AnInfectedFile_IsRefusedAndNeverStored()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var response = await docs.UploadAsync(page.Id, DocScope.Virus, "report.pdf", "application/pdf");

    await ApiAssert.ValidationErrorAsync(response, "File");
    Assert.Contains("virus", await response.Content.ReadAsStringAsync(), StringComparison.Ordinal);
    Assert.False(Directory.Exists(Path.Combine(Factory.StoragePath, "docs", Guid.Parse(docs.Project.Id).ToString("N"))));
  }

  [Fact]
  public async Task WhileTheAntivirusIsDown_AFileWaitsUntilItIsFoundClean()
  {
    var docs = await DocScope.CreateAsync(WithoutAntivirus());
    var page = await docs.CreateAsync("Spec");

    var file = await docs.AddFileAsync(page.Id);
    using var waiting = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file.Id}");
    await ScanAsync();
    using var scanned = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file.Id}");

    Assert.False(file.IsReady);
    Assert.Equal(HttpStatusCode.Conflict, waiting.StatusCode);
    Assert.Equal(HttpStatusCode.OK, scanned.StatusCode);
  }

  [Fact]
  public async Task AVirusFoundLater_RemovesTheFileAndItsCopies()
  {
    var docs = await DocScope.CreateAsync(WithoutAntivirus());
    var page = await docs.CreateAsync("Spec");
    using var uploaded = await docs.UploadAsync(page.Id, DocScope.Virus, "report.pdf", "application/pdf");
    var file = (await uploaded.Content.ReadFromJsonAsync<DocFileResponse>())!;
    using var saved = await docs.SaveAsync(page.Id, new { type = "file", attrs = new { fileId = file.Id } });
    var copy = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{page.Id}/duplicate");
    var copiedId = (await docs.GetAsync(copy.Id)).Content!.Value
      .GetProperty("content")[0].GetProperty("attrs").GetProperty("fileId").GetString();

    await ScanAsync();
    using var original = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{file.Id}");
    using var copied = await docs.SendAsync(HttpMethod.Get, $"/{copy.Id}/files/{copiedId}");

    Assert.Equal(HttpStatusCode.Conflict, original.StatusCode);
    Assert.Contains("virus was found", await original.Content.ReadAsStringAsync(), StringComparison.Ordinal);
    Assert.Equal(HttpStatusCode.Conflict, copied.StatusCode);
    Assert.Empty(Directory.GetFiles(Path.Combine(Factory.StoragePath, "docs", Guid.Parse(docs.Project.Id).ToString("N"))));
  }

  [Fact]
  public async Task ACleanFile_IsScannedAgainAWeekLater()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    var file = await docs.AddFileAsync(page.Id);

    var afterSixDays = await ListToScanAsync(TimeSpan.FromDays(6));
    var afterAWeek = await ListToScanAsync(TimeSpan.FromDays(8));

    Assert.True(file.IsReady);
    Assert.DoesNotContain(afterSixDays, key => IsOf(key, file));
    Assert.Contains(afterAWeek, key => IsOf(key, file));

    static bool IsOf(string key, DocFileResponse file) =>
      key.EndsWith(Guid.Parse(file.Id).ToString("N"), StringComparison.Ordinal);
  }

  [Fact]
  public async Task AProgram_IsRefusedWhateverItsName()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");

    using var response = await docs.UploadAsync(page.Id, [0x4D, 0x5A, 0x90, 0, 3, 0, 0, 0], "holiday.jpg", "image/jpeg");

    await ApiAssert.ValidationErrorAsync(response, "File");
  }

  /// <summary>The same API, talking to an antivirus that is not there.</summary>
  private ApiTestClient WithoutAntivirus() =>
    new(Factory
      .WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        services.Replace(ServiceDescriptor.Singleton(new FileScanningOptions
        {
          Provider = FileScanningProvider.ClamAv,
          Host = "127.0.0.1",
          Port = 1
        }))))
      .CreateClient());

  /// <summary>Scans what waits, as the server does every minute, with the antivirus back.</summary>
  private async Task ScanAsync()
  {
    await using var scope = Factory.Services.CreateAsyncScope();
    var scans = scope.ServiceProvider.GetRequiredService<DocFileScans>();

    foreach (var key in await scans.ListAsync(CancellationToken.None))
    {
      Assert.NotEqual(FileScanVerdict.Unavailable, await scans.ScanAsync(key, CancellationToken.None));
    }
  }

  private async Task<IReadOnlyList<string>> ListToScanAsync(TimeSpan later)
  {
    await using var scope = Factory.Services.CreateAsyncScope();
    return await ActivatorUtilities
      .CreateInstance<DocFileScans>(scope.ServiceProvider, new LaterClock(later))
      .ListAsync(CancellationToken.None);
  }
}
