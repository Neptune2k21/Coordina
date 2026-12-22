using System.Globalization;
using Coordina.Api.Core.Hosting;
using Coordina.Api.Core.Persistence;
using Coordina.Api.Core.Scanning;
using Coordina.Api.Core.Storage;
using Coordina.Api.Modules.Boards;
using Coordina.Api.Modules.Docs;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Coordina.Api.Integration.Tests.Support;

/// <summary>The API as it runs in production, on a migrated database of its own.</summary>
public sealed class ApiTestApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
  /// <summary>The web app origin the test API allows, as a deployment would configure it.</summary>
  public const string WebAppOrigin = "https://app.coordina.test";

  private TestDatabase? _database;

  /// <summary>Where this API's uploaded files go: a folder of its own, removed with it.</summary>
  public string StoragePath { get; } = Path.Combine(Path.GetTempPath(), $"coordina-files-{Guid.NewGuid():N}");

  /// <summary>The largest upload in tests, small so a test past it stays quick.</summary>
  public const long MaxFileBytes = 1024 * 1024;

  /// <summary>The antivirus of docker/compose.test.yml, which knows the EICAR test virus.</summary>
  internal static FileScanningOptions Scanning { get; } = new()
  {
    Provider = FileScanningProvider.ClamAv,
    Host = "127.0.0.1",
    Port = int.Parse(Environment.GetEnvironmentVariable("CLAMAV_TEST_PORT") ?? "3311", CultureInfo.InvariantCulture)
  };

  internal TestDatabase Database => _database
    ?? throw new InvalidOperationException("The test database is not initialized.");

  public async Task InitializeAsync() =>
    _database = await TestDatabaseServer.CreateMigratedDatabaseAsync();

  async Task IAsyncLifetime.DisposeAsync()
  {
    await DisposeAsync();

    if (_database is not null)
    {
      await _database.DisposeAsync();
    }

    if (Directory.Exists(StoragePath))
    {
      Directory.Delete(StoragePath, recursive: true);
    }
  }

  protected override void ConfigureWebHost(IWebHostBuilder builder)
  {
    builder.UseEnvironment(HostEnvironmentExtensions.TestingEnvironment);
    builder.UseSetting("Cors:AllowedOrigins:0", WebAppOrigin);
    builder.UseSetting(BoardsModule.SnapshotSetting, "false");
    builder.UseSetting(DocsModule.UpkeepSetting, "false");

    // Replaced as a service, not as a setting: .env would win over a setting
    // and point the tests at the development database.
    builder.ConfigureTestServices(services =>
    {
      services.Replace(ServiceDescriptor.Singleton(Database.Options));
      services.Replace(ServiceDescriptor.Singleton(
        new FileStorageOptions { LocalPath = StoragePath, MaxFileBytes = MaxFileBytes }));
      services.Replace(ServiceDescriptor.Singleton(Scanning));
      services.Replace(ServiceDescriptor.Singleton<IFileScanner, ClamAvFileScanner>());
    });
  }
}
