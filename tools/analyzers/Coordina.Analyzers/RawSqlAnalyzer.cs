using System.Collections.Immutable;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

namespace Coordina.Analyzers;

/// <summary>Reports EF Core's raw SQL methods, anywhere in the API (CQ6010).</summary>
[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class RawSqlAnalyzer : ArchitectureAnalyzer
{
  private static readonly ImmutableDictionary<string, string> SafeMethods = ImmutableDictionary<string, string>.Empty
    .Add("ExecuteSqlRaw", "ExecuteSql")
    .Add("ExecuteSqlRawAsync", "ExecuteSqlAsync")
    .Add("FromSqlRaw", "FromSql")
    .Add("SqlQueryRaw", "SqlQuery");

  public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics { get; } =
    [Rules.RawSql];

  private protected override void Analyze(FileContext file)
  {
    foreach (var (name, symbol) in file.References())
    {
      if (symbol is IMethodSymbol
        && SafeMethods.TryGetValue(symbol.Name, out var safe)
        && ApiNamespaces.IsIn(symbol.ContainingNamespace?.ToDisplayString(), "Microsoft.EntityFrameworkCore"))
      {
        file.Report(Rules.RawSql, name, symbol.Name, safe);
      }
    }
  }
}
