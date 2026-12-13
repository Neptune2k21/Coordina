using System;
using System.Collections.Immutable;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

namespace Coordina.Analyzers;

/// <summary>
/// Reports a module using another module's Infrastructure, apart from
/// Infrastructure using its entities (CQ6006).
/// </summary>
[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class ModuleInfrastructureAnalyzer : ArchitectureAnalyzer
{
  private const string Infrastructure = "Infrastructure";

  public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics { get; } =
    [Rules.ModuleInfrastructure];

  private protected override void Analyze(FileContext file)
  {
    var module = ApiNamespaces.ModuleOf(file.Namespace);

    if (module is null)
    {
      return;
    }

    var inInfrastructure = ApiNamespaces.HasSegment(file.Namespace, Infrastructure);

    foreach (var (name, type) in file.TypeReferences())
    {
      var target = type.ContainingNamespace?.ToDisplayString();
      var owner = ApiNamespaces.ModuleOf(target);

      if (owner is null || owner == module || !ApiNamespaces.HasSegment(target, Infrastructure))
      {
        continue;
      }

      if (!(inInfrastructure && type.Name.EndsWith("Entity", StringComparison.Ordinal)))
      {
        file.Report(Rules.ModuleInfrastructure, name, type.Name, owner);
      }
    }
  }
}
