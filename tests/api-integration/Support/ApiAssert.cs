using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace Coordina.Api.Integration.Tests.Support;

/// <summary>Checks on API answers that say why a request was refused.</summary>
public static class ApiAssert
{
  /// <summary>
  /// For a limit test: a value within the limit is stored, one past it is
  /// rejected on <paramref name="field"/>.
  /// </summary>
  public static async Task WithinLimitAsync(HttpResponseMessage response, bool withinLimit, string field)
  {
    ArgumentNullException.ThrowIfNull(response);

    if (!withinLimit)
    {
      await ValidationErrorAsync(response, field);
      return;
    }

    Assert.True(
      response.IsSuccessStatusCode,
      $"Expected {field} to be accepted, got {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
  }

  /// <summary>
  /// The request was rejected as invalid because of each of
  /// <paramref name="fields"/>. A bare 400 would also pass when another rule
  /// rejects it, so the field is what proves the rule under test works.
  /// </summary>
  public static async Task ValidationErrorAsync(HttpResponseMessage response, params string[] fields)
  {
    ArgumentNullException.ThrowIfNull(response);
    ArgumentNullException.ThrowIfNull(fields);

    var body = await response.Content.ReadAsStringAsync();
    Assert.True(
      response.StatusCode == HttpStatusCode.BadRequest,
      $"Expected 400 for {string.Join(", ", fields)}, got {(int)response.StatusCode}: {body}");

    var problem = JsonSerializer.Deserialize<ValidationProblemDetails>(body, JsonSerializerOptions.Web);
    Assert.NotNull(problem);
    Assert.All(fields, field => Assert.True(
      problem.Errors.ContainsKey(field),
      $"Expected an error on {field}, got: {string.Join(", ", problem.Errors.Keys)}"));
  }
}
