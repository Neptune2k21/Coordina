using Microsoft.AspNetCore.Mvc;

namespace Coordina.Api.Core.Http;

internal static class UploadEndpointExtensions
{
  /// <summary>Room for the form around the file.</summary>
  private const long FormOverheadBytes = 64 * 1024;

  /// <summary>
  /// Makes an endpoint take one file as a form. The request stops being read
  /// past <paramref name="maxFileBytes"/>, and each user may send only so many
  /// files a minute. Every endpoint that receives a file goes through here.
  /// </summary>
  public static RouteHandlerBuilder AcceptsUpload(this RouteHandlerBuilder endpoint, long maxFileBytes)
  {
    ArgumentNullException.ThrowIfNull(endpoint);

    var maxRequestBytes = maxFileBytes + FormOverheadBytes;

    return endpoint
      // The API reads a bearer token, never a cookie, so no other site can send a form for the user.
      .DisableAntiforgery()
      .RequireRateLimiting(RateLimiting.Uploads)
      .WithMetadata(new RequestSizeLimitAttribute(maxRequestBytes))
      .WithFormOptions(multipartBodyLengthLimit: maxRequestBytes)
      .Accepts<IFormFile>("multipart/form-data");
  }
}
