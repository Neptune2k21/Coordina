using Microsoft.Net.Http.Headers;

namespace Coordina.Api.Core.Http;

/// <summary>
/// Sends a file someone uploaded. Whatever is in it, the browser runs nothing
/// from it: its type is never guessed, and opened on its own it is a closed
/// sandbox. Endpoints send stored files with this, never with <c>Results.File</c>.
/// </summary>
/// <param name="content">Closed once sent.</param>
/// <param name="contentType">What the API found the file to be, never what its sender said.</param>
/// <param name="downloadName">The name to save it under, or <c>null</c> to show it in the page.</param>
/// <param name="version">Changes when the content does, so a browser can keep its copy.</param>
internal sealed class UntrustedFileHttpResult(
  Stream content,
  string contentType,
  string? downloadName,
  string version) : IResult
{
  public Task ExecuteAsync(HttpContext httpContext)
  {
    ArgumentNullException.ThrowIfNull(httpContext);

    var headers = httpContext.Response.Headers;
    headers.XContentTypeOptions = "nosniff";
    headers.ContentSecurityPolicy = "default-src 'none'; sandbox";
    headers["Cross-Origin-Resource-Policy"] = "same-origin";
    // Kept by the browser but asked for again each time: someone who lost
    // access, or the next person on the same computer, gets nothing from it.
    headers.CacheControl = "private, no-cache";

    return TypedResults
      .Stream(content, contentType, downloadName, entityTag: new EntityTagHeaderValue($"\"{version}\""))
      .ExecuteAsync(httpContext);
  }
}
