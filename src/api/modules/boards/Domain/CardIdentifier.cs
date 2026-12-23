using System.Globalization;

namespace Coordina.Api.Modules.Boards.Domain;

/// <summary>
/// What people call a card, as WEB-12: its project's key, then its number in
/// the project. A number is never given twice, even once its card is deleted.
/// </summary>
internal readonly record struct CardIdentifier(string ProjectKey, int Number)
{
  public override string ToString() =>
    string.Create(CultureInfo.InvariantCulture, $"{ProjectKey}-{Number}");

  /// <summary>The identifier someone typed, "web-12" or "WEB 12", or null when it is not one.</summary>
  public static CardIdentifier? Parse(string? text)
  {
    var typed = (text ?? string.Empty).Trim();
    var separator = typed.LastIndexOfAny(['-', ' ']);

    if (separator <= 0
      || !int.TryParse(typed.AsSpan(separator + 1), NumberStyles.None, CultureInfo.InvariantCulture, out var number)
      || number == 0)
    {
      return null;
    }

    return new CardIdentifier(typed[..separator].TrimEnd().ToUpperInvariant(), number);
  }
}
