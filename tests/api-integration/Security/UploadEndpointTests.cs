using Coordina.Api.Core.Http;
using Coordina.Api.Integration.Tests.Support;
using Microsoft.AspNetCore.Http.Metadata;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace Coordina.Api.Integration.Tests.Security;

/// <summary>
/// Every endpoint that receives a form must go through core's AcceptsUpload, so
/// none can be sent files without end.
/// </summary>
public sealed class UploadEndpointTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public void EveryUpload_IsLimitedInSizeAndRate()
  {
    var uploads = Factory.Services
      .GetRequiredService<EndpointDataSource>()
      .Endpoints
      .Where(endpoint => endpoint.Metadata
        .GetOrderedMetadata<IAcceptsMetadata>()
        .Any(accepts => accepts.ContentTypes.Contains("multipart/form-data")))
      .ToArray();

    Assert.NotEmpty(uploads);
    Assert.All(uploads, endpoint =>
    {
      Assert.Equal(RateLimiting.Uploads, endpoint.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName);
      Assert.NotNull(endpoint.Metadata.GetMetadata<IRequestSizeLimitMetadata>()?.MaxRequestBodySize);
    });
  }
}
