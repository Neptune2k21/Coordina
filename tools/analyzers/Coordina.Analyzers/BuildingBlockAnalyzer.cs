using System.Collections.Immutable;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

namespace Coordina.Analyzers;

/// <summary>Reports a module doing by hand what core does for every module (CQ6009).</summary>
[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class BuildingBlockAnalyzer : ArchitectureAnalyzer
{
  private const string PeriodicWorker = "core's PeriodicWorker, which survives failures and gives each step its scope,";
  private const string UntrustedFile = "core's UntrustedFileHttpResult, which keeps an uploaded file from running anything,";
  private const string AcceptsUpload = "core's AcceptsUpload, which limits the size and the rate of uploads,";

  /// <summary>
  /// What core replaces: a type, or a member as <c>Type.Member</c>. When core
  /// gains a building block, what it replaces goes here.
  /// </summary>
  private static readonly ImmutableDictionary<string, string> Replacements = ImmutableDictionary<string, string>.Empty
    .Add("Microsoft.Extensions.Hosting.BackgroundService", PeriodicWorker)
    .Add("Microsoft.Extensions.Hosting.IHostedService", PeriodicWorker)
    .Add("Npgsql.PostgresException", "core's exception.IsUniqueViolation()")
    .Add("Microsoft.AspNetCore.Http.Results.File", UntrustedFile)
    .Add("Microsoft.AspNetCore.Http.Results.Stream", UntrustedFile)
    .Add("Microsoft.AspNetCore.Http.Results.Bytes", UntrustedFile)
    .Add("Microsoft.AspNetCore.Http.TypedResults.File", UntrustedFile)
    .Add("Microsoft.AspNetCore.Http.TypedResults.Stream", UntrustedFile)
    .Add("Microsoft.AspNetCore.Http.TypedResults.Bytes", UntrustedFile)
    .Add("Microsoft.AspNetCore.Builder.RoutingEndpointConventionBuilderExtensions.DisableAntiforgery", AcceptsUpload);

  public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics { get; } =
    [Rules.BuildingBlock];

  private protected override void Analyze(FileContext file)
  {
    if (ApiNamespaces.ModuleOf(file.Namespace) is null)
    {
      return;
    }

    foreach (var (name, symbol) in file.References())
    {
      var fullName = symbol is INamedTypeSymbol
        ? symbol.ToDisplayString()
        : $"{symbol.ContainingType?.ToDisplayString()}.{symbol.Name}";

      if (Replacements.TryGetValue(fullName, out var replacement))
      {
        file.Report(Rules.BuildingBlock, name, symbol.Name, replacement);
      }
    }
  }
}
