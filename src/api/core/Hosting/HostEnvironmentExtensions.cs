namespace Coordina.Api.Core.Hosting;

internal static class HostEnvironmentExtensions
{
  public const string TestingEnvironment = "Testing";

  public static bool IsTesting(this IHostEnvironment environment) =>
    environment.IsEnvironment(TestingEnvironment);

  /// <summary>
  /// Whether this server may hold real data. Settings that protect it have no
  /// default there: the API refuses to start until someone chose a value.
  /// </summary>
  public static bool IsDeployed(this IHostEnvironment environment) =>
    !environment.IsDevelopment() && !environment.IsTesting();
}
