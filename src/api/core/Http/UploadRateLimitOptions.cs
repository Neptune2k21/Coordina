namespace Coordina.Api.Core.Http;

/// <summary>
/// How many files one user may send per window, bound from
/// <c>RateLimiting:Uploads</c> (<c>RateLimiting__Uploads__PermitLimit</c>,
/// <c>RateLimiting__Uploads__WindowSeconds</c> as environment variables).
/// </summary>
internal sealed class UploadRateLimitOptions
{
  public const string SectionName = "RateLimiting:Uploads";

  /// <summary>Enough to drop a folder of screenshots into a page at once.</summary>
  public int PermitLimit { get; init; } = 60;

  public int WindowSeconds { get; init; } = 60;

  public void Validate()
  {
    if (PermitLimit < 1 || WindowSeconds < 1)
    {
      throw new InvalidOperationException(
        "RateLimiting:Uploads needs a PermitLimit and a WindowSeconds of at least 1.");
    }
  }
}
