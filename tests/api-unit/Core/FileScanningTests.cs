using Coordina.Api.Core.Scanning;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Hosting.Internal;

namespace Coordina.Api.Unit.Tests.Core;

public sealed class FileScanningTests
{
  [Theory]
  [InlineData("stream: OK", "Clean", null)]
  [InlineData("stream: Eicar-Signature FOUND", "Infected", "Eicar-Signature")]
  [InlineData("INSTREAM size limit exceeded. ERROR", "Unavailable", null)]
  [InlineData("stream: O", "Unavailable", null)]
  [InlineData("", "Unavailable", null)]
  public void OnlyAPlainOk_MeansClean(string reply, string verdict, string? threat)
  {
    var scan = ClamAvFileScanner.Read(reply);

    Assert.Equal(verdict, scan.Verdict.ToString());
    Assert.Equal(threat, scan.Threat);
  }

  [Theory]
  [InlineData("Production", null, false)]
  [InlineData("Production", "None", true)]
  [InlineData("Production", "ClamAv", true)]
  [InlineData("Development", null, true)]
  public void AServer_SaysWhetherItScansFiles(string environment, string? provider, bool starts)
  {
    var configuration = new ConfigurationBuilder()
      .AddInMemoryCollection([new("FileScanning:Provider", provider)])
      .Build();

    var failure = Record.Exception(() => FileScanningOptions.FromConfiguration(
      configuration,
      new HostingEnvironment { EnvironmentName = environment }));

    Assert.Equal(starts, failure is null);
  }
}
