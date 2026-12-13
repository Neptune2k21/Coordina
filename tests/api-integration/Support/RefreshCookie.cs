namespace Coordina.Api.Integration.Tests.Support;

/// <summary>The refresh cookie as a browser handles it: kept from a response, sent back on a request.</summary>
public static class RefreshCookie
{
  public const string Name = "coordina_refresh";

  public static string Of(HttpResponseMessage response)
  {
    ArgumentNullException.ThrowIfNull(response);

    var header = Assert.Single(response.Headers.GetValues("Set-Cookie"));

    return header[(Name.Length + 1)..header.IndexOf(';', StringComparison.Ordinal)];
  }

  public static void Attach(HttpRequestMessage request, string cookie)
  {
    ArgumentNullException.ThrowIfNull(request);

    request.Headers.Add("Cookie", $"{Name}={cookie}");
  }

  /// <summary>Posts to a cookie endpoint such as refresh or logout, as the web app does.</summary>
  public static async Task<HttpResponseMessage> PostAsync(
    HttpClient http,
    string path,
    string? cookie,
    bool withCsrfHeader = true)
  {
    ArgumentNullException.ThrowIfNull(http);

    using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(path, UriKind.Relative));

    if (cookie is not null)
    {
      Attach(request, cookie);
    }

    if (withCsrfHeader)
    {
      request.Headers.Add("X-Requested-With", "coordina-web");
    }

    return await http.SendAsync(request);
  }
}
