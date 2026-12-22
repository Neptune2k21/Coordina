using System.Collections.Immutable;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

namespace Coordina.Analyzers;

/// <summary>
/// Reports a layer of a module using a layer or a framework that is not its
/// business (CQ6008). Another module's Infrastructure is CQ6006's.
/// </summary>
[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class ModuleLayerAnalyzer : ArchitectureAnalyzer
{
  private const string Domain = "Domain";
  private const string Contracts = "Contracts";
  private const string Application = "Application";
  private const string Infrastructure = "Infrastructure";

  private static readonly ImmutableDictionary<string, ImmutableHashSet<string>> ForbiddenLayers =
    ImmutableDictionary<string, ImmutableHashSet<string>>.Empty
      .Add(Domain, [Contracts, Application, Infrastructure])
      .Add(Contracts, [Application, Infrastructure])
      .Add(Application, [Infrastructure])
      .Add(Infrastructure, [Contracts]);

  private static readonly ImmutableArray<(string Root, string Kind)> Frameworks =
  [
    ("Microsoft.AspNetCore", "HTTP"),
    ("Microsoft.EntityFrameworkCore", "persistence"),
    ("Npgsql", "persistence")
  ];

  public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics { get; } =
    [Rules.ModuleLayer];

  private protected override void Analyze(FileContext file)
  {
    var layer = ApiNamespaces.LayerOf(file.Namespace);

    if (layer is null || !ForbiddenLayers.TryGetValue(layer, out var forbidden))
    {
      return;
    }

    var module = ApiNamespaces.ModuleOf(file.Namespace);

    foreach (var (name, type) in file.TypeReferences())
    {
      var target = type.ContainingNamespace?.ToDisplayString();
      var targetLayer = ApiNamespaces.LayerOf(target);
      var isOthersInfrastructure = targetLayer == Infrastructure && ApiNamespaces.ModuleOf(target) != module;

      if (targetLayer is not null && forbidden.Contains(targetLayer) && !isOthersInfrastructure)
      {
        file.Report(Rules.ModuleLayer, name, type.Name, targetLayer, layer);
      }
      else if (layer != Infrastructure && FrameworkOf(target) is { } framework)
      {
        file.Report(Rules.ModuleLayer, name, type.Name, framework, layer);
      }
    }
  }

  private static string? FrameworkOf(string? target)
  {
    foreach (var (root, kind) in Frameworks)
    {
      if (ApiNamespaces.IsIn(target, root))
      {
        return kind;
      }
    }

    return null;
  }
}
