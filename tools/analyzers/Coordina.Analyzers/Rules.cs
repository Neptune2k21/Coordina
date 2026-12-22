using Microsoft.CodeAnalysis;

namespace Coordina.Analyzers;

/// <summary>
/// The architecture rules. Like the quality tool's rules, each message says
/// what to use instead, and the description says why the rule exists.
/// </summary>
internal static class Rules
{
  private const string Category = "Architecture";
  private const string HelpLink = "https://github.com/Neptune2k21/Coordina/blob/master/CONTRIBUTING.md#architecture-rules";

  public static readonly DiagnosticDescriptor LayerDependency = Create(
    "CQ6001",
    "Layers depend only on the layers below them",
    "'{0}' is in {1}, which {2} may not depend on",
    "The API is layered modules → shared → core. Core is the kernel every module plugs into, so it never reaches into shared helpers or modules, and shared never reaches into modules.");

  public static readonly DiagnosticDescriptor SystemClock = Create(
    "CQ6002",
    "Modules read the time from TimeProvider",
    "Inject TimeProvider instead of reading {0}",
    "Reading the system clock directly makes time-dependent behavior impossible to test. TimeProvider is registered by core and faked in tests.");

  public static readonly DiagnosticDescriptor ClaimParsing = Create(
    "CQ6003",
    "Only the auth module reads claims",
    "Bind CurrentUser instead of reading claims with '{0}'",
    "Claims are an authentication detail. Core's CurrentUser gives every other module the signed-in user, so claim names and parsing live in one place.");

  public static readonly DiagnosticDescriptor DbContextPlacement = Create(
    "CQ6004",
    "Only Infrastructure uses CoordinaDbContext",
    "Use the module's store instead of CoordinaDbContext outside Infrastructure",
    "Endpoints and application code go through a store interface, so persistence stays behind one seam and can be tested and changed on its own.");

  public static readonly DiagnosticDescriptor ModuleResultType = Create(
    "CQ6005",
    "Modules use core's Result types",
    "Return Result, Result<T> and Error from core instead of declaring '{0}'",
    "One result type lets every endpoint map success and errors to HTTP the same way.");

  public static readonly DiagnosticDescriptor ModuleInfrastructure = Create(
    "CQ6006",
    "A module's Infrastructure is private, except its entities",
    "'{0}' is in the {1} module's Infrastructure; go through that module's Application or Contracts instead",
    "All entities map to the one CoordinaDbContext, so a module's Infrastructure may navigate to or join another module's entities. Stores, options and other Infrastructure services stay private to their module, and code outside Infrastructure never depends on another module's persistence.");

  public static readonly DiagnosticDescriptor ModuleDependency = Create(
    "CQ6007",
    "Modules use only the modules listed for them",
    "'{0}' belongs to the {1} module, which {2} may not use; it may use {3}",
    "Modules form a one-way chain, so each can be understood, tested and changed without the ones built on it. The allowed dependencies are listed in ModuleDependencyAnalyzer; when a lower module must tell a higher one something, it declares an interface the higher one implements, like IWorkspaceDepartureHandler.");

  public static readonly DiagnosticDescriptor ModuleLayer = Create(
    "CQ6008",
    "The layers of a module keep to what they are for",
    "'{0}' is {1}, which {2} code may not use",
    "Domain and Application hold the rules, so they run and are tested without HTTP or a database. Contracts are the shapes sent over HTTP, and Infrastructure stores the domain, never those shapes.");

  public static readonly DiagnosticDescriptor BuildingBlock = Create(
    "CQ6009",
    "Modules use core's building blocks",
    "Use {1} instead of '{0}'",
    "Core already solves this once, with the failures and the attacks it has to survive. A module that solves it again gets one of them wrong.");

  public static readonly DiagnosticDescriptor RawSql = Create(
    "CQ6010",
    "SQL is never built from a string",
    "Use {1} with an interpolated string instead of '{0}'",
    "The interpolated methods send every value as a parameter. The raw ones run the text as it is, so one concatenated value is an SQL injection.");

  private static DiagnosticDescriptor Create(string id, string title, string message, string description) =>
    new(id, title, message, Category, DiagnosticSeverity.Error, isEnabledByDefault: true, description, HelpLink);
}
