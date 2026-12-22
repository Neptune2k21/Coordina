# Contributing to Coordina

Thank you for taking the time to improve Coordina. The project is currently a pre-MVP foundation, so contributions should strengthen the platform shape instead of adding disconnected product fragments.

## Development Principles

Coordina favors:

| Principle | Expectation |
| --- | --- |
| Clear module boundaries | Keep backend changes inside the owning feature module unless shared infrastructure is truly required |
| Server-side authorization | Never rely on frontend state for access control |
| Small pull requests | Prefer focused changes with clear behavior and tests |
| Typed contracts | Keep API contracts explicit and frontend clients typed |
| Repeatable quality | The full quality gate should pass locally before review |
| Product restraint | Prefer foundations that make the first real MVP easier to build |

## Local Setup

Install dependencies:

```bash
pnpm --dir src/web install
dotnet restore Coordina.slnx -m:1
dotnet tool restore
```

Create your environment file:

```bash
cp .env.example .env
```

Start local infrastructure (Docker is required to run the app and the API tests):

```bash
make docker-up
```

Apply migrations:

```bash
make api-migrate
```

Run the app:

```bash
make dev
```

## Contribution Workflow

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
Questions go to [Discussions](https://github.com/Neptune2k21/Coordina/discussions),
vulnerabilities to a private advisory (see [SECURITY.md](SECURITY.md)).

### 1. Start from an issue

Every pull request starts from an issue, except typo or one-line doc fixes.

1. Search the existing issues, then open one with the bug or feature template.
2. A maintainer triages it: `status: needs triage` becomes `status: accepted`,
   `status: needs info`, or a `resolution:` label.
3. Comment on an accepted issue to take it, and wait to be assigned before
   starting. This avoids two people building the same thing.

New to the project? Look for
[`good first issue`](https://github.com/Neptune2k21/Coordina/labels/good%20first%20issue)
and [`help wanted`](https://github.com/Neptune2k21/Coordina/labels/help%20wanted).

### 2. Work in your fork

Only maintainers create branches in this repository. Contributors work in a fork:

```bash
gh repo fork Neptune2k21/Coordina --clone
cd Coordina
git switch -c fix/invite-consumption-race
```

Name branches `<type>/<short-description>`, using the commit types below.
Keep your branch current by rebasing, not merging:

```bash
git fetch upstream
git rebase upstream/master
```

### 3. Open a pull request against `master`

`master` is the only long-lived branch. It is protected:

| Rule | Effect |
| --- | --- |
| Pull request required | Nobody pushes to `master` directly |
| 1 approval from a code owner | See `.github/CODEOWNERS` |
| New commits dismiss approvals | A reviewer approves what is actually merged |
| Conversations resolved | Every review thread is closed before merging |
| `CI OK` passes | Every CI job the change needs passed (see [Quality Checks](#quality-checks)) |
| `Conventional title` passes | The PR title follows the commit style below |
| Branch up to date | The branch is rebased on the latest `master` |
| Squash merge only | One pull request becomes one commit on `master` |

CodeQL also runs on pull requests. It is not required to merge yet, but look at
any alert it reports on your changes: open the check's details, or the
**Security** tab, to see the path through the code and the suggested fix.

Open a draft pull request early if you want feedback. Link the issue with
`Closes #123` in the description. For a first contribution, a maintainer has to
approve the CI run before it starts.

### 4. Labels

| Group | Labels | Set by |
| --- | --- | --- |
| Type | `type: bug`, `type: feature`, `type: docs`, `type: refactor`, `type: test`, `type: chore`, `type: security`, `type: dependencies` | Issue template or maintainer |
| Area | `area: api`, `area: web`, `area: graph-engine`, `area: infra` | Labeler workflow on pull requests, maintainer on issues |
| Status | `status: needs triage`, `status: needs info`, `status: accepted`, `status: blocked` | Maintainer |
| Priority | `priority: critical`, `priority: high`, `priority: low` | Maintainer |
| Resolution | `resolution: duplicate`, `resolution: invalid`, `resolution: wontfix` | Maintainer |
| Community | `good first issue`, `help wanted` | Maintainer |
| Release | `breaking change` | Maintainer |

Release notes are grouped by the `type:` label of each merged pull request.

## Backend Guidelines

The API follows a feature-module layout:

```text
src/api/modules/<feature>
├── Application
├── Contracts
├── Domain
├── Infrastructure
├── <Feature>Module.cs
└── <Feature>Endpoints.cs
```

Modules build on two foundation layers instead of re-implementing plumbing:
`src/api/core` (module contract, results, HTTP mapping, current user,
persistence, exclusive locks) and `src/api/shared` (business building blocks:
validation, text, enum codes, ordering). See `docs/architecture.mdx` for the
full list. When a second module needs something a module wrote for itself,
move it to `shared` (or `core` if it is plumbing) instead of copying it.

When adding backend behavior:

1. Put business rules in `Application`.
2. Keep HTTP request and response shapes in `Contracts`.
3. Keep EF entities, their `IEntityTypeConfiguration`, and database queries in `Infrastructure`. Store enum columns with `HasEnumCode(maxLength)`, and serialize writes that read then change shared state (such as positions) with `RunExclusiveAsync(scope, id, …)`.
4. Return `Result`/`Result<T>` from services (`return Error.NotFound();`) instead of throwing for normal user-facing outcomes.
5. Build field errors with `ValidationErrors` (`Required`, `MaxLength`, `Code<TEnum>` for enum fields), normalize input with `TextNormalizer`, format enums with `EnumCode`, and keep user-ordered items with `OrderedPositions`.
6. Map endpoint groups with `MapApiGroup`, which requires an authenticated user. Mark public endpoints with `AllowAnonymous()` and add them to `EndpointAuthorizationTests`.
7. In endpoints, take `CurrentUser` and map results with `ToOkResult`, `ToCreatedResult`, or `ToNoContentResult`.
8. Inject `TimeProvider` instead of reading `DateTimeOffset.UtcNow`.
9. Register a new module by implementing `IModule` and adding it to `AddModules` in `Program.cs`.
10. Add integration tests for endpoint behavior.
11. Add migrations when persistence changes.

When a class that implements one interface grows past 500 lines, split it
into `partial` files by area, named `<Type>.<Area>.cs`, instead of inventing
helper classes. The board stores do this: `PostgresBoardStore.cs` holds the
board and the helpers the areas share, and `PostgresBoardStore.Cards.cs`,
`.Lists.cs` and so on hold one area each. Only a `partial` type may use that
naming (`CQ1101`).

### Architecture rules

The layering and module conventions are Roslyn analyzers
(`tools/analyzers/Coordina.Analyzers`). They run inside the compiler, so your
editor underlines a violation as you type, and `dotnet build` fails on it:

| Rule | What it enforces |
| --- | --- |
| `CQ6001` | `core` never uses `shared` or modules; `shared` never uses modules |
| `CQ6002` | Modules read the time from `TimeProvider`, not `DateTime.UtcNow` or `DateTimeOffset.Now` |
| `CQ6003` | Only the auth module reads claims; the others bind `CurrentUser` |
| `CQ6004` | Only a module's `Infrastructure` uses `CoordinaDbContext` |
| `CQ6005` | Modules return core's `Result` types instead of declaring their own `*Result` |
| `CQ6006` | A module never uses another module's `Infrastructure`, except its `*Entity` types from its own `Infrastructure` |
| `CQ6007` | A module uses only the modules listed for it in `ModuleDependencyAnalyzer`, so modules never form a cycle |
| `CQ6008` | `Domain` and `Application` know neither HTTP nor the database; `Contracts` use only `Domain`; `Infrastructure` never uses `Contracts` |
| `CQ6009` | Modules use core's building blocks: `PeriodicWorker`, `IsUniqueViolation`, `AcceptsUpload`, `UntrustedFileHttpResult` |
| `CQ6010` | SQL is never built from a string: `ExecuteSqlAsync` and `FromSql`, never their `Raw` versions |

A new module goes in the `ModuleDependencyAnalyzer` table, after the modules it
uses. A new building block in core goes in the `BuildingBlockAnalyzer` table,
next to what it replaces.

They check symbols, not text, so a type reached through a `global using` or an
alias is caught too. EF migrations are exempt. Their tests are in
`tests/analyzers`.

Three more conventions need the running app, so they stay tests that `make
api-test` runs:

| Test | Rule |
| --- | --- |
| `EndpointAuthorizationTests` | Every endpoint requires authorization or is explicitly anonymous, and anonymous routes are allow-listed |
| `ModuleRegistrationTests` | Every `IModule` implementation is registered in `Program.cs` |
| `UploadEndpointTests` | Every endpoint that receives a file limits its size and its rate |

If a rule blocks a legitimate change, change the rule in the same pull request
and explain why.

Authorization rules must be enforced by the API. Frontend checks may improve UX, but they are not security boundaries.

For now, avoid adding public API documentation sections to the README for every endpoint. Endpoint details should live in OpenAPI/Scalar and tests; the root README should explain the project, architecture, and current state.

## Frontend Guidelines

The web app is organized by feature:

```text
src/web/src/features/<feature>
```

A feature is used from outside only through its `index.ts`. It may only depend
on the features declared for it in `src/web/lint/module-boundaries.js`, and
shared code (`components`, `lib`, `types`) never imports a feature. ESLint
reports any import that breaks this, and the full rules are in
[docs/architecture.mdx](docs/architecture.mdx#frontend-rules).

When adding frontend behavior:

1. Keep API calls in a feature API client.
2. Keep reusable state in a context only when multiple screens need it.
3. Prefer existing UI primitives from `src/components/ui`.
4. Keep form validation explicit and user-facing errors actionable.
5. Add Vitest tests for component or state logic when behavior can regress.
6. Add Playwright coverage for important user flows.

## Database Changes

Create a migration with:

```bash
make api-migration name=DescriptiveMigrationName
```

Apply migrations locally:

```bash
make api-migrate
```

Check whether model changes need a migration:

```bash
make api-migrations-check
```

This compares the current EF model with the last migration snapshot and fails
with EF's error message when they differ. It does not connect to PostgreSQL,
but the API still needs its configuration in `.env` (copy `.env.example` during
setup). The check runs before tests in `make quality` and first in the API
suite used by `make verify` and CI. It does not create or apply migrations.

Before submitting a database change, verify:

| Check | Reason |
| --- | --- |
| The migration has a clear name | Keeps schema history readable |
| Delete behavior is intentional | Prevents unexpected data loss |
| Indexes match query patterns | Keeps workspace-scoped queries efficient |
| Constraints enforce important invariants | Avoids depending only on application code |

## Quality Checks

`tools/quality` is our own quality tool. It checks naming, file names,
namespaces, module layout and commit messages, and it works out which test
suites a change can break. The same tool runs on your machine and in CI, so
both give the same answer.

| Command | What it does |
| --- | --- |
| `make check` | Checks the files you changed since `origin/master`, then lists the suites they affect |
| `make check-all` | Checks the whole repository. Part of `make lint`; CI runs it on every pull request |
| `make affected` | Explains which suites your change needs, and why |
| `make verify` | Runs only those suites. `make verify skip=e2e` leaves out the end-to-end tests |
| `make suite name=api` | Runs one suite, exactly as its CI job does |
| `make quality-rules` | Lists every rule with the reason it exists |
| `make hooks` | Enables git hooks: staged files and the commit message are checked before each commit |

Every message names its rule, such as `CQ1102`, and explains why the rule
exists.

`make check` also looks for duplicated code (`CQ4001`) in C#, TypeScript and
C++ with [jscpd](https://github.com/kucherenko/jscpd), installed with the web
app's dev dependencies. It compares your changes with the whole repository, so
copying an unchanged file is caught too, but it only reports clones that touch
the files you changed. The pre-commit hook skips this check to stay fast; `make
check` and CI run it, and CI fails if jscpd is not installed.

The same goes for the web app's ESLint (`eslint/...` rules, configured in
`src/web/eslint.config.js`): `make check` lints the web files you changed and
`make check-all` the whole app, with the same report and CI annotations. The
rules in `src/web/lint` are the app's own: which feature may use which, which
folder of a feature may use which, and what is done in one place only (dates,
motion, choices and days to pick, calls to the API). `CQ2002` does the same for
colours and easings in stylesheets. The rules use TypeScript types, so they
catch problems such as a promise passed where React expects a plain callback;
that takes about 5 seconds. Errors fail the check; warnings, such as a file
over 500 lines, are shown so you can decide.

The graph engine's C++ goes through clang-format (`.clang-format`) and
clang-tidy (`.clang-tidy`, relaxed for test code in
`tests/graph-engine/.clang-tidy`). Both report like the other rules:
`clang-format` for a line to reformat, `clang-tidy/<check>` for a finding, with
a link to what the check looks for. Each release of these tools formats and
analyses a little differently, so the quality tool only uses the versions
pinned in `tools/clang/requirements.txt`:

```bash
make cpp-tools            # installs them into .tools/clang (needs python3 and pip)
make graph-engine-format  # reformats every C++ file
```

clang-tidy only sees a header through a `.cpp` file that includes it, so `make
check` reads the `#include` lines and analyses exactly the `.cpp` files that
include a changed header, directly or not, in parallel. It reports findings in
the files you changed only; changing one of the settings files checks the
whole engine. Without the tools, `make check` says so and goes on, and CI
fails. `compile_flags.txt` gives clang-tidy the standard and include folders,
and editors that use clangd read it too.

Run `make check` while you work instead of the whole `make quality`, then
`make verify` before pushing.

### How CI runs

CI uses the same impact analysis, so a pull request only runs what it can
break:

1. **Plan** runs `quality affected` against `master` and lists the suites the
   change needs in the run summary.
2. **Quality rules** (`quality check --all`) always runs.
3. Each suite (`quality`, `graph-engine`, `api`, `web`, `e2e`) is a job that
   runs only when the plan includes it. It runs `make suite name=<suite>`, so it
   uses the same make targets as `make verify`.
4. **CI OK** passes when no job failed or was cancelled. A suite the change did
   not need is skipped, and that is fine. It is the only CI check branch
   protection requires, so adding or splitting a job does not change the
   protection rules.

Pushes to `master` run every suite. Documentation-only changes run only the
quality rules, and so do changes to the C++ lint settings, which no build
reads. A change limited to `tests/graph-engine` runs the graph-engine suite
alone, since the API only loads the library built from `src/graph-engine`.

On pull requests, problems show as annotations on the changed lines. On
`master`, CI also writes the results as SARIF (`quality check --all --sarif
quality.sarif`) and uploads them to GitHub code scanning. The Security tab
then lists every known problem under `coordina-quality`, the baseline
included, and closes an alert when its fix reaches `master`.

### Known issues and exceptions

`.quality/baseline.json` records the errors that existed when a rule was
introduced. They do not fail the check, but any new error does. When you fix
one, `make check` says so; run `make quality-baseline` and commit the smaller
file. The baseline should only ever shrink: a pull request that grows it needs
a reason in its description.

When a rule is wrong for one specific line, suppress it there with the rule id
and the reason. The reason is required, so a reviewer can judge it:

```csharp
// quality-ignore CQ1101: one file holds the whole wire contract.
```

clang-tidy findings use clang-tidy's own `NOLINT`, so the editor hides them
too. `CQ3002` holds it to the same standard: it names the checks and gives a
reason after a colon, on one line.

```cpp
// NOLINTNEXTLINE(readability-suspicious-call-argument): the new edge closes a cycle when target already reaches source.
```

If a rule is wrong in general, change the rule in `tools/quality` in the same
pull request, with a test.

## API Contract

`contracts/openapi.json` is the contract between the API and the web app. It
is generated from the API and committed, so every change to a request or a
response shows up in review.

- Each endpoint declares its success response with `.Produces<T>(status)`.
- A string that carries an enum code is annotated, for example
  `[property: EnumCodes<BoardTaskStatus>] string TaskStatus`, so the contract
  lists the allowed values instead of any string.
- After changing an endpoint or a contract type, run `make contract` and
  commit the updated files. `ApiContractTests` fails in CI when
  `contracts/openapi.json` is out of date.

The web app's types for API data (`Board`, `Project`, `Workspace`...) are
aliases of `src/web/src/types/api-contract.ts`, which `make contract` generates
from the contract. Renaming or retyping a field in the API therefore breaks
the web build at every place that uses it, in the same pull request. `make
lint` checks that the generated file matches the contract. Types that only
describe what the web app sends, like form values, stay hand-written.

Because of this, the quality tool only runs the web suites for an API change
when the contract changes too.

## Graph Engine ABI

The API calls the C++ engine through the C structs and enums in
`src/graph-engine/include/coordina_graph_engine.h`, and `NativeGuidGraphEngine`
declares the same structs in C#. Nothing at runtime checks that the two agree:
a field that differs on one side corrupts memory without failing.

`contracts/graph-engine-abi.json` records every struct's size and field offsets
and every enum's values, as the C++ compiler sees them. Each side checks
itself against that file:

- `make graph-engine-test` fails when the header no longer matches the file.
  `tests/graph-engine/abi_layout.cpp` lists the fields and values to print, and
  it does not compile if a struct field or an enum value is missing from it.
- `GraphEngineAbiTests` fails when a C# struct or enum differs from the file,
  or when C# marshals a struct the file does not describe.

After changing the header, update `abi_layout.cpp` if needed, run `make
graph-engine-abi`, then update the C# side until `make api-test` passes. The
same contract is checked against the native and C# layouts in CI on Linux,
Windows and macOS. The C# graph-engine tests also load and call the native
library on each platform.

`make graph-engine-sanitize` runs the native tests under AddressSanitizer and
UndefinedBehaviorSanitizer, which catch out-of-bounds access, use after free,
leaks and undefined behaviour that the plain tests can pass despite. CI runs
it with the rest of the graph-engine suite on Linux only.

## Testing

A test goes to the lowest level that can catch the bug. For the API:

| Project | Use it for | Needs |
| --- | --- | --- |
| `tests/api-unit` | A rule or a calculation, without starting the API | CMake and a C++20 compiler for the graph engine |
| `tests/api-integration` | Anything that needs the API running or a database | Docker |

Integration tests run the real API on PostgreSQL. `make api-test` starts their
database (`docker/compose.test.yml`), which is separate from your development
one. To run them from an editor, start it first with `make docker-test-up`.
[docs/testing.mdx](docs/testing.mdx) describes every level and the rules tests
follow.

Integration tests derive from `ApiTest`, which provides an API with a database of
its own and an `ApiTestClient` (`Api`) for setup and requests:

```csharp
public sealed class ProjectRulesTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task Member_CannotPermanentlyDeleteProject()
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);
    var member = await Api.AddMemberAsync(owner.AccessToken, workspace.Id);
    var project = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id);

    var response = await Api.SendAsync(
      HttpMethod.Delete,
      $"/workspaces/{workspace.Id}/projects/{project.Id}/permanent",
      member.AccessToken);

    Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
  }
}
```

Response shapes live in `tests/api-integration/Support/ApiContracts.cs`. They describe the
JSON the web client receives, so update them when a contract changes on purpose.
Add a setup helper to `ApiTestClient` when a second test file needs it.

Run focused tests while developing:

```bash
make api-test-unit
make api-test-integration
make web-test
make web-typecheck
```

Run the full quality gate before opening a pull request:

```bash
make quality
```

If Playwright has not installed Chromium yet:

```bash
pnpm --dir src/web exec playwright install --with-deps chromium
```

## Formatting

Use the project formatters:

```bash
make format
```

Format checks are enforced in CI. Do not hand-format large generated blocks unless the formatter cannot handle them.

## Pull Request Checklist

Before requesting review, confirm:

```text
[ ] The change is focused and explained clearly.
[ ] The change fits the current pre-MVP direction.
[ ] Backend behavior has a test at the lowest level that can catch a regression.
[ ] Backend code uses core/shared building blocks instead of local copies.
[ ] Frontend behavior has component, state, or e2e tests where appropriate.
[ ] Database changes include an EF migration.
[ ] Security-sensitive behavior is enforced server-side.
[ ] New public endpoints use AllowAnonymous() and are allow-listed in EndpointAuthorizationTests.
[ ] make check reports no new errors, and make verify passes.
[ ] make quality passes locally.
[ ] Documentation was updated if commands, contracts, or setup changed.
```

## Commit Style

Pull requests are squash-merged, so the **pull request title** becomes the
commit on `master`. CI checks that it follows
[Conventional Commits](https://www.conventionalcommits.org/): a type, an
optional scope, and a lowercase imperative summary without a final period, in
72 characters or fewer. Mark breaking changes with `!` (`feat(api)!: ...`).
Dependabot pull requests are renamed automatically to follow this style, and
only they may go over the length limit.

Allowed types: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`,
`ci`, `chore`, `revert`. Use the same style for the commits inside your branch:

```text
feat(boards): add card effort estimate
fix(workspaces): consume invites atomically
refactor(api): move persistence into core
test(api): enforce module conventions
docs: document context-aware planning
```

Keep each commit focused and building on its own. Avoid vague messages such as
`update`, `fix stuff`, or `changes`.

## Reviewing

Reviews should focus on correctness first:

| Priority | Look for |
| --- | --- |
| Behavior | Does the change do what it claims? |
| Security | Are access rules enforced by the API? |
| Tests | Would the tests fail if the behavior regressed? |
| Maintainability | Does the change fit the existing module shape and reuse core/shared? |
| Product feel | Is the user experience clear and consistent? |

Keep feedback specific and actionable.

## License

Coordina is licensed under [AGPL-3.0-only](LICENSE). By submitting a pull
request, you agree that your contribution is licensed under the same terms.

## Releases

Maintainers release from `master` by pushing a `vX.Y.Z` tag and drafting a
GitHub release from it with generated notes. Only maintainers can create,
move, or delete `v*` tags.
