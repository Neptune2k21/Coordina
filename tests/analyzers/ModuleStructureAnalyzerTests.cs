using Coordina.Analyzers.Tests.Support;

namespace Coordina.Analyzers.Tests;

/// <summary>What a module may be built on, and what each of its layers may use: CQ6007 and CQ6008.</summary>
public sealed class ModuleStructureAnalyzerTests
{
  [Fact]
  public async Task Module_UsingOneItIsNotBuiltOn_IsReported()
  {
    var diagnostics = await AnalyzerHarness.RunAsync<ModuleDependencyAnalyzer>(
      ("src/api/modules/projects/Application/ProjectAccess.cs", Declaration("Projects.Application", "ProjectAccess")),
      ("src/api/modules/boards/Application/BoardReader.cs", Declaration("Boards.Application", "BoardReader", uses: "Projects.Application.ProjectAccess")),
      ("src/api/modules/workspaces/Application/WorkspaceReader.cs", Declaration("Workspaces.Application", "WorkspaceReader", uses: "Projects.Application.ProjectAccess")));

    Assert.Equal(["CQ6007 src/api/modules/workspaces/Application/WorkspaceReader.cs:5"], diagnostics);
  }

  [Fact]
  public async Task Module_MissingFromTheTable_MayUseNoOtherModule()
  {
    var diagnostics = await AnalyzerHarness.RunAsync<ModuleDependencyAnalyzer>(
      ("src/api/modules/auth/Application/Account.cs", Declaration("Auth.Application", "Account")),
      ("src/api/modules/reports/Application/Report.cs", Declaration("Reports.Application", "Report", uses: "Auth.Application.Account")));

    Assert.Equal(["CQ6007 src/api/modules/reports/Application/Report.cs:5"], diagnostics);
  }

  [Fact]
  public void Modules_AreListedAfterTheOnesTheyUse_SoTheyNeverFormACycle()
  {
    var listed = new HashSet<string>(StringComparer.Ordinal);

    foreach (var (module, uses) in ModuleDependencyAnalyzer.Dependencies)
    {
      Assert.All(uses, used => Assert.Contains(used, listed));
      Assert.True(listed.Add(module), $"{module} is listed twice.");
    }
  }

  [Theory]
  [InlineData("Domain", "Contracts", true)]
  [InlineData("Domain", "Application", true)]
  [InlineData("Contracts", "Domain", false)]
  [InlineData("Contracts", "Application", true)]
  [InlineData("Application", "Contracts", false)]
  [InlineData("Application", "Infrastructure", true)]
  [InlineData("Infrastructure", "Application", false)]
  [InlineData("Infrastructure", "Contracts", true)]
  public async Task Layer_UsesOnlyTheLayersItIsBuiltOn(string layer, string usedLayer, bool isReported)
  {
    var diagnostics = await AnalyzerHarness.RunAsync<ModuleLayerAnalyzer>(
      ("used.cs", Declaration($"Boards.{usedLayer}", "Used")),
      ("probe.cs", Declaration($"Boards.{layer}", "Probe", uses: $"Boards.{usedLayer}.Used")));

    Assert.Equal(isReported ? ["CQ6008 probe.cs:5"] : [], diagnostics);
  }

  [Theory]
  [InlineData("Domain", "Microsoft.AspNetCore.Http", true)]
  [InlineData("Application", "Microsoft.EntityFrameworkCore", true)]
  [InlineData("Application", "Microsoft.Extensions.Logging", false)]
  [InlineData("Infrastructure", "Microsoft.EntityFrameworkCore", false)]
  public async Task Rules_StayFreeOfHttpAndPersistence(string layer, string framework, bool isReported)
  {
    var diagnostics = await AnalyzerHarness.RunAsync<ModuleLayerAnalyzer>(
      ("framework.cs", $"namespace {framework};\n\npublic sealed class Used;"),
      ("probe.cs",
        $$"""
        namespace Coordina.Api.Modules.Boards.{{layer}};

        public sealed class Probe
        {
          public {{framework}}.Used? Value { get; set; }
        }
        """));

    Assert.Equal(isReported ? ["CQ6008 probe.cs:5"] : [], diagnostics);
  }

  private static string Declaration(string layer, string name, string uses = "") =>
    $$"""
    namespace Coordina.Api.Modules.{{layer}};

    public sealed class {{name}}
    {
      {{(uses.Length == 0 ? string.Empty : $"public Coordina.Api.Modules.{uses}? Value {{ get; set; }}")}}
    }
    """;
}
