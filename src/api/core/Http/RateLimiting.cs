using System.Globalization;
using System.Threading.RateLimiting;
using Coordina.Api.Core.Hosting;
using Coordina.Api.Core.Security;
using Microsoft.AspNetCore.RateLimiting;

namespace Coordina.Api.Core.Http;

/// <summary>
/// The limits an endpoint opts in to with
/// <c>RequireRateLimiting(RateLimiting.Auth)</c>.
/// </summary>
internal static class RateLimiting
{
  /// <summary>
  /// Endpoints that check a password or create an account, per client IP,
  /// against password guessing and sign-up spam.
  /// </summary>
  public const string Auth = "auth";

  /// <summary>Endpoints that receive a file, per user. <c>AcceptsUpload</c> applies it.</summary>
  public const string Uploads = "uploads";

  /// <summary>Enough for a person who mistypes a password, far too few for guessing one.</summary>
  private const int AuthPermitLimit = 10;

  /// <summary>Enough to drop a folder of screenshots into a page at once.</summary>
  private const int UploadPermitLimit = 60;

  public static IServiceCollection AddRateLimiting(
    this IServiceCollection services,
    IConfiguration configuration,
    IHostEnvironment environment)
  {
    ArgumentNullException.ThrowIfNull(configuration);
    ArgumentNullException.ThrowIfNull(environment);

    var auth = Limit(configuration, environment, "RateLimiting:Auth", AuthPermitLimit);
    var uploads = Limit(configuration, environment, "RateLimiting:Uploads", UploadPermitLimit);

    return services.AddRateLimiter(limiter =>
    {
      limiter.OnRejected = RejectAsync;
      limiter.AddPolicy(Auth, context => Partition(auth, context.Connection.RemoteIpAddress?.ToString()));
      limiter.AddPolicy(Uploads, context => Partition(
        uploads,
        context.User.TryGetUserId(out var userId) ? userId.ToString() : null));
    });
  }

  /// <summary>The configured limit, or none.</summary>
  private static RateLimitOptions? Limit(
    IConfiguration configuration,
    IHostEnvironment environment,
    string sectionName,
    int permitLimit)
  {
    var section = configuration.GetSection(sectionName);
    var options = new RateLimitOptions { PermitLimit = permitLimit };
    section.Bind(options);
    options.Validate(sectionName);

    // Every test client shares one address, so a limit would make tests depend
    // on each other. Tests that check a limit configure it explicitly.
    return environment.IsTesting() && !section.Exists() ? null : options;
  }

  private static RateLimitPartition<string> Partition(RateLimitOptions? options, string? client) =>
    options is null
      ? RateLimitPartition.GetNoLimiter(string.Empty)
      : RateLimitPartition.GetFixedWindowLimiter(
        client ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
          PermitLimit = options.PermitLimit,
          Window = TimeSpan.FromSeconds(options.WindowSeconds),
          QueueLimit = 0
        });

  private static async ValueTask RejectAsync(OnRejectedContext context, CancellationToken cancellationToken)
  {
    var seconds = context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter)
      ? Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds))
      : (int?)null;

    if (seconds is not null)
    {
      context.HttpContext.Response.Headers.RetryAfter = seconds.Value.ToString(CultureInfo.InvariantCulture);
    }

    await TypedResults.Problem(
      seconds is null
        ? "Too many attempts. Wait a moment, then try again."
        : $"Too many attempts. Try again in {seconds} second{(seconds == 1 ? string.Empty : "s")}.",
      statusCode: StatusCodes.Status429TooManyRequests)
      .ExecuteAsync(context.HttpContext);
  }
}
