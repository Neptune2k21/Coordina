using Coordina.Analyzers.Tests.Support;

namespace Coordina.Analyzers.Tests;

/// <summary>What core does once for every module: CQ6009 and CQ6010.</summary>
public sealed class BuildingBlockAnalyzerTests
{
  // Stand in for the real types, which the analyzer recognises by name.
  private const string Frameworks =
    """
    namespace Microsoft.Extensions.Hosting
    {
      public abstract class BackgroundService;
    }

    namespace Microsoft.AspNetCore.Http
    {
      public static class Results
      {
        public static object Stream(object content) => content;

        public static object Ok(object value) => value;
      }
    }

    namespace Microsoft.EntityFrameworkCore
    {
      public static class RelationalQueryableExtensions
      {
        public static object FromSqlRaw(this object set, string sql) => set;

        public static object FromSql(this object set, System.FormattableString sql) => set;
      }
    }
    """;

  [Theory]
  [InlineData("Coordina.Api.Modules.Boards.Infrastructure", true)]
  [InlineData("Coordina.Api.Core.Background", false)]
  public async Task WhatCoreReplaces_IsReportedInModules_Only(string declaredNamespace, bool isReported)
  {
    var diagnostics = await AnalyzerHarness.RunAsync<BuildingBlockAnalyzer>(
      ("frameworks.cs", Frameworks),
      ("probe.cs",
        $$"""
        using Microsoft.AspNetCore.Http;
        using Microsoft.Extensions.Hosting;

        namespace {{declaredNamespace}};

        public sealed class Probe : BackgroundService
        {
          public static object File(object content) => Results.Stream(content);

          public static object Value(object value) => Results.Ok(value);
        }
        """));

    Assert.Equal(isReported ? ["CQ6009 probe.cs:6", "CQ6009 probe.cs:8"] : [], diagnostics);
  }

  [Theory]
  [InlineData("Coordina.Api.Modules.Boards.Infrastructure")]
  [InlineData("Coordina.Api.Core.Persistence")]
  public async Task RawSql_IsReportedEverywhereInTheApi(string declaredNamespace)
  {
    var diagnostics = await AnalyzerHarness.RunAsync<RawSqlAnalyzer>(
      ("frameworks.cs", Frameworks),
      ("probe.cs",
        $$"""
        using Microsoft.EntityFrameworkCore;

        namespace {{declaredNamespace}};

        public static class Probe
        {
          public static object Unsafe(object set, string name) => set.FromSqlRaw("SELECT '" + name + "'");

          public static object Safe(object set, string name) => set.FromSql($"SELECT {name}");
        }
        """));

    Assert.Equal(["CQ6010 probe.cs:7"], diagnostics);
  }
}
