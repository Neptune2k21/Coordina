using Coordina.Api.Core.Hosting;
using Coordina.Api.Core.Security;
using System.Threading.RateLimiting;

namespace Coordina.Api.Core.Http;

/// <summary>
/// Limits how many files one user may send per window. Endpoints opt in with
/// <c>RequireRateLimiting(UploadRateLimiting.Policy)</c>.
/// </summary>
internal static class UploadRateLimiting
{
  public const string Policy = "upload";

  public static IServiceCollection AddUploadRateLimiting(
    this IServiceCollection services,
    IConfiguration configuration,
    IHostEnvironment environment)
  {
    ArgumentNullException.ThrowIfNull(configuration);
    ArgumentNullException.ThrowIfNull(environment);

    var section = configuration.GetSection(UploadRateLimitOptions.SectionName);
    var options = section.Get<UploadRateLimitOptions>() ?? new UploadRateLimitOptions();
    options.Validate();

    var isLimited = !environment.IsEnvironment(CoreHostingExtensions.TestingEnvironment) || section.Exists();

    return services.AddRateLimiter(limiter =>
      limiter.AddPolicy(Policy, context => isLimited
        ? RateLimitPartition.GetFixedWindowLimiter(
          context.User.TryGetUserId(out var userId) ? userId : Guid.Empty,
          _ => new FixedWindowRateLimiterOptions
          {
            PermitLimit = options.PermitLimit,
            Window = TimeSpan.FromSeconds(options.WindowSeconds),
            QueueLimit = 0
          })
        : RateLimitPartition.GetNoLimiter(Guid.Empty)));
  }
}
