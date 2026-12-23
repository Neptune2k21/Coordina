using System;
using System.Collections.Generic;
using System.Collections.Immutable;
using System.Linq;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

namespace Coordina.Analyzers;

/// <summary>Reports a module using one it is not built on (CQ6007).</summary>
[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class ModuleDependencyAnalyzer : ArchitectureAnalyzer
{
  /// <summary>
  /// The modules each module may use. A module is listed after the ones it
  /// uses, so the modules never form a cycle. One missing from here may use no
  /// other module, and none may use it, until it is added.
  /// </summary>
  internal static readonly ImmutableArray<KeyValuePair<string, ImmutableArray<string>>> Dependencies =
  [
    Module("Auth"),
    Module("Health"),
    Module("Workspaces", "Auth"),
    Module("Projects", "Auth", "Workspaces"),
    Module("Boards", "Auth", "Workspaces", "Projects"),
    Module("Docs", "Auth", "Workspaces", "Projects"),
    Module("Insights", "Workspaces", "Projects", "Boards"),
    Module("Work", "Projects", "Boards"),
    Module("Search", "Workspaces", "Projects", "Boards", "Docs")
  ];

  private static readonly ImmutableDictionary<string, ImmutableArray<string>> Allowed =
    Dependencies.ToImmutableDictionary(StringComparer.Ordinal);

  public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics { get; } =
    [Rules.ModuleDependency];

  private protected override void Analyze(FileContext file)
  {
    var module = ApiNamespaces.ModuleOf(file.Namespace);

    if (module is null)
    {
      return;
    }

    var allowed = Allowed.TryGetValue(module, out var listed) ? listed : [];

    foreach (var (name, type) in file.TypeReferences())
    {
      var owner = ApiNamespaces.ModuleOf(type.ContainingNamespace?.ToDisplayString());

      if (owner is not null && owner != module && !allowed.Contains(owner))
      {
        file.Report(
          Rules.ModuleDependency,
          name,
          type.Name,
          owner,
          module,
          allowed.IsEmpty ? "no other module" : string.Join(", ", allowed));
      }
    }
  }

  private static KeyValuePair<string, ImmutableArray<string>> Module(string name, params string[] uses) =>
    new(name, uses.ToImmutableArray());
}
