namespace Coordina.Api.Core.Http;

/// <summary>
/// How many requests one client may make per window, bound from a section of
/// <c>RateLimiting</c>, such as <c>RateLimiting:Auth</c>
/// (<c>RateLimiting__Auth__PermitLimit</c> and
/// <c>RateLimiting__Auth__WindowSeconds</c> as environment variables).
/// </summary>
internal sealed class RateLimitOptions
{
  public required int PermitLimit { get; init; }

  public int WindowSeconds { get; init; } = 60;

  public void Validate(string sectionName)
  {
    if (PermitLimit < 1 || WindowSeconds < 1)
    {
      throw new InvalidOperationException(
        $"{sectionName} needs a PermitLimit and a WindowSeconds of at least 1.");
    }
  }
}
