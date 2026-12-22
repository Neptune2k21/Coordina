namespace Coordina.Api.Integration.Tests.Support;

/// <summary>The time it will be some while from now.</summary>
internal sealed class LaterClock(TimeSpan later) : TimeProvider
{
  public override DateTimeOffset GetUtcNow() => System.GetUtcNow() + later;
}
