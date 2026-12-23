namespace Coordina.Api.Shared.Search;

/// <summary>How closely a name matches what was typed, the closest first.</summary>
internal enum NameRank
{
  /// <summary>The whole name was typed.</summary>
  Exact,

  /// <summary>The name starts with what was typed.</summary>
  Start,

  /// <summary>Every word typed starts a word of the name, in any order.</summary>
  WordStarts,

  /// <summary>Every word typed is somewhere in the name.</summary>
  Contained,

  /// <summary>Every word typed is a slip away from the start of a word of the name.</summary>
  Typo
}
