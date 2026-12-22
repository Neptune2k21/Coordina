using Coordina.Api.Core.Http;

namespace Coordina.Api.Unit.Tests.Core;

public sealed class RateLimitOptionsTests
{
  [Fact]
  public void Window_IsAMinuteUnlessConfigured()
  {
    var options = new RateLimitOptions { PermitLimit = 10 };

    options.Validate("RateLimiting:Auth");
    Assert.Equal(60, options.WindowSeconds);
  }

  [Theory]
  [InlineData(0, 60)]
  [InlineData(10, 0)]
  [InlineData(-1, -1)]
  public void LimitBelowOne_FailsAtStartupAndNamesTheSetting(int permitLimit, int windowSeconds)
  {
    var options = new RateLimitOptions { PermitLimit = permitLimit, WindowSeconds = windowSeconds };

    var exception = Assert.Throws<InvalidOperationException>(() => options.Validate("RateLimiting:Uploads"));
    Assert.StartsWith("RateLimiting:Uploads ", exception.Message, StringComparison.Ordinal);
  }
}
