using Coordina.Api.Core.Results;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

internal static class DocRules
{
  public const int MaxTitleLength = 200;

  /// <summary>Icon sets a page icon may come from, by their Iconify prefix.</summary>
  public static readonly IReadOnlySet<string> IconSets = new HashSet<string>(["ph"], StringComparer.Ordinal);

  public const int MaxIconLength = 64;

  /// <summary>Pages nest at most this deep, the top level counting as one.</summary>
  public const int MaxDepth = 10;

  public const int RecentLimit = 8;

  public static ValidationErrors ValidateDetails(string? title, string? icon) =>
    new ValidationErrors()
      .MaxLength("Title", title, "Title", MaxTitleLength)
      .MaxLength("Icon", icon, "Icon", MaxIconLength)
      .AddIf(
        !string.IsNullOrWhiteSpace(icon) && !IsIcon(icon.Trim()),
        "Icon",
        "Icon must be an icon id such as \"ph:rocket-launch\" (set:name, Phosphor icons).");

  /// <summary>An Iconify-style id, <c>set:name</c>, from a known set, in kebab case.</summary>
  public static bool IsIcon(string icon)
  {
    var parts = icon.Split(':');

    return parts.Length == 2
      && IconSets.Contains(parts[0])
      && parts[1].Length > 0
      && parts[1].Split('-').All(word => word.Length > 0 && word.All(character => char.IsAsciiLetterLower(character) || char.IsAsciiDigit(character)));
  }

  /// <summary>Why a subtree <paramref name="height"/> levels tall cannot go under a parent, if it cannot.</summary>
  public static Error? ParentProblem(DocTree tree, Guid? parentId, int height)
  {
    if (parentId is { } id && tree.Find(id) is not { IsTrashed: false })
    {
      return Error.Validation("ParentId", "Parent page not found.");
    }

    return tree.Depth(parentId) + height > MaxDepth
      ? Error.Validation("ParentId", $"Pages nest {MaxDepth} levels deep at most.")
      : null;
  }
}
