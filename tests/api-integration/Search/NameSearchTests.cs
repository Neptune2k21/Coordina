using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Search;

/// <summary>Finding the things of a workspace by their name.</summary>
public sealed class NameSearchTests(ApiTestApplicationFactory factory) : ApiTest(factory)
{
  [Fact]
  public async Task EveryKind_IsFoundByName_WithWhatTellsItApart()
  {
    var board = await BoardScope.CreateAsync(Api);
    var doing = board.Board.Lists.Single(list => list.TaskStatus == "IN_PROGRESS");
    await board.AddCardAsync(doing.Id, "Checkout form");
    var live = await board.AddCardAsync(board.FirstList.Id, "Checkout live");
    await board.UpdateCardAsync(live.Id, new { milestoneDate = "2027-06-01" });
    var project = await Api.CreateProjectAsync(board.Owner.AccessToken, board.Workspace.Id, "Checkout");
    var folder = await CreatePageAsync(board, "Specs", kind: "FOLDER");
    await CreatePageAsync(board, "Checkout spec", folder.Id);

    var hits = await FindAsync(board, "checkout");

    Assert.Equal(["PROJECT", "MILESTONE", "PAGE", "CARD"], hits.Select(hit => hit.Kind));
    Assert.Equal(project.Id, hits[0].Id);
    Assert.Equal(new DateOnly(2027, 6, 1), hits[1].Card!.MilestoneDate);
    Assert.Equal(["Specs"], hits[2].Path);
    Assert.Equal(board.Project.Name, hits[2].Project.Name);
    Assert.Equal((doing.Title, "IN_PROGRESS", false), (hits[3].Card!.ListTitle, hits[3].Card!.TaskStatus, hits[3].Card!.IsCompleted));
  }

  [Fact]
  public async Task TheClosestName_ComesFirst_WhateverItNames()
  {
    var board = await BoardScope.CreateAsync(Api);
    await board.AddCardAsync(board.FirstList.Id, "Rework the billing");
    await board.AddCardAsync(board.FirstList.Id, "Billing");
    await CreatePageAsync(board, "Billing rules");

    var hits = await FindAsync(board, "billing");

    Assert.Equal(["Billing", "Rework the billing", "Billing rules"], hits.Select(hit => hit.Name));
  }

  [Theory]
  [InlineData("ecran")]
  [InlineData("ACCUEIL écran")]
  [InlineData("acueil")]
  [InlineData("ércan")]
  public async Task Accents_Capitals_Order_AndTypos_DoNotMatter(string typed)
  {
    var board = await BoardScope.CreateAsync(Api);
    await board.AddCardAsync(board.FirstList.Id, "Écran d'Accueil");
    await CreatePageAsync(board, "Maquette de l'écran accueil");

    var hits = await FindAsync(board, typed);

    Assert.Equal(["Maquette de l'écran accueil", "Écran d'Accueil"], hits.Select(hit => hit.Name).OrderDescending(StringComparer.Ordinal).Reverse());
  }

  [Fact]
  public async Task AnIdentifier_FindsItsCard_AndAKeyItsProject()
  {
    var board = await BoardScope.CreateAsync(Api);
    var key = board.Project.Key;
    var card = await board.AddCardAsync(board.FirstList.Id, "Checkout form");
    await board.AddCardAsync(board.FirstList.Id, $"Follow up on {key}-1");

    var byIdentifier = await FindAsync(board, $"{key}-1".ToLowerInvariant());

    Assert.Equal(["Checkout form", $"Follow up on {key}-1"], byIdentifier.Select(hit => hit.Name));
    Assert.Equal((card.Id, card.Identifier), (byIdentifier[0].Id, byIdentifier[0].Card!.Identifier));
    Assert.Equal(board.Project.Id, (await FindAsync(board, key))[0].Id);
    Assert.Empty(await FindAsync(board, $"{key}-99"));
    Assert.Empty(await FindAsync(board, "nope-1"));
  }

  [Fact]
  public async Task Typos_AreLeftOutWhenSomethingMatchesAsTyped()
  {
    var board = await BoardScope.CreateAsync(Api);
    await board.AddCardAsync(board.FirstList.Id, "Launch day");
    await board.AddCardAsync(board.FirstList.Id, "Lunch menu");

    Assert.Equal(["Launch day"], (await FindAsync(board, "launch")).Select(hit => hit.Name));
  }

  [Theory]
  [InlineData("100%", "100% done")]
  [InlineData("snake_case", "snake_case names")]
  [InlineData("a\\b", "a\\b path")]
  public async Task SignsSqlReadsAsWildcards_AreJustLetters(string typed, string title)
  {
    var board = await BoardScope.CreateAsync(Api);
    await board.AddCardAsync(board.FirstList.Id, title);
    await board.AddCardAsync(board.FirstList.Id, "1000 snakeXcase ab");

    Assert.Equal([title], (await FindAsync(board, typed)).Select(hit => hit.Name));
  }

  [Fact]
  public async Task PagesAMemberMayNotSee_StayHidden_EvenFromWhatTyposFind()
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var secret = await docs.CreateAsync("Salaries", access: "INVITED_ONLY");
    await docs.CreateAsync("Salaries by team", secret.Id);
    await docs.CreateAsync("Salareis draft");

    // Only a typo away for the member, who must not learn that a closer name exists.
    var asMember = await FindAsync(docs.Workspace.Id, member.AccessToken, "salaries");
    var asOwner = await FindAsync(docs.Workspace.Id, docs.Owner.AccessToken, "salaries");
    await docs.ShareAsync(secret.Id, "INVITED_ONLY", [new { userId = member.User.Id, permission = "VIEW" }]);
    var onceInvited = await FindAsync(docs.Workspace.Id, member.AccessToken, "salaries");

    Assert.Equal(["Salareis draft"], asMember.Select(hit => hit.Name));
    Assert.Equal(["Salaries", "Salaries by team"], asOwner.Select(hit => hit.Name));
    Assert.Equal(["Salaries", "Salaries by team"], onceInvited.Select(hit => hit.Name));
  }

  [Fact]
  public async Task AProjectOwner_SeesTheHiddenPagesOfTheirProjectOnly()
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var theirs = await Api.CreateProjectAsync(member.AccessToken, docs.Workspace.Id, "Theirs");
    await docs.CreateAsync("Budget here", access: "INVITED_ONLY");
    await Api.SendForAsync<DocPageResponse>(
      HttpMethod.Post,
      $"/workspaces/{docs.Workspace.Id}/projects/{theirs.Id}/docs",
      docs.Owner.AccessToken,
      new { title = "Budget there", access = "INVITED_ONLY" });

    Assert.Equal(["Budget there"], (await FindAsync(docs.Workspace.Id, member.AccessToken, "budget")).Select(hit => hit.Name));
  }

  [Fact]
  public async Task TrashedPages_Folders_AndArchivedProjects_AreLeftOut()
  {
    var docs = await DocScope.CreateAsync(Api);
    var trashed = await docs.CreateAsync("Roadmap old");
    await docs.CreateAsync("Roadmap folder", kind: "FOLDER");
    using var deleted = await docs.SendAsync(HttpMethod.Delete, $"/{trashed.Id}");
    var archived = await Api.CreateProjectAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Roadmap archive");
    using var gone = await Api.SendAsync(
      HttpMethod.Delete,
      $"/workspaces/{docs.Workspace.Id}/projects/{archived.Id}",
      docs.Owner.AccessToken);

    Assert.True(gone.IsSuccessStatusCode);
    Assert.Empty(await FindAsync(docs.Workspace.Id, docs.Owner.AccessToken, "roadmap"));
  }

  [Fact]
  public async Task AtEqualCloseness_TheCurrentProject_ThenOpenCards_ComeFirst()
  {
    var board = await BoardScope.CreateAsync(Api);
    var done = board.Board.Lists.Single(list => list.TaskStatus == "DONE");
    var other = await Api.CreateProjectAsync(board.Owner.AccessToken, board.Workspace.Id, "Other");
    var otherBoard = await Api.CreateBoardAsync(board.Owner.AccessToken, board.Workspace.Id, other.Id, "CUSTOM", null);
    await board.AddCardAsync(done.Id, "Deploy done");
    await board.AddCardAsync(board.FirstList.Id, "Deploy here");
    await Api.SendForAsync<BoardResponse>(
      HttpMethod.Post,
      $"/workspaces/{board.Workspace.Id}/projects/{other.Id}/boards/{otherBoard.Id}/lists/{otherBoard.Lists.First().Id}/cards",
      board.Owner.AccessToken,
      new { title = "Deploy there" });

    var fromHere = await FindAsync(board, "deploy", board.Project.Id);
    var fromThere = await FindAsync(board, "deploy", other.Id);

    Assert.Equal(["Deploy here", "Deploy done", "Deploy there"], fromHere.Select(hit => hit.Name));
    Assert.Equal(["Deploy there", "Deploy here", "Deploy done"], fromThere.Select(hit => hit.Name));
  }

  [Fact]
  public async Task AKindWithManyMatches_ShowsTheFirstSix()
  {
    var board = await BoardScope.CreateAsync(Api);

    for (var number = 1; number <= 8; number++)
    {
      await board.AddCardAsync(board.FirstList.Id, $"Task {number}");
    }

    await CreatePageAsync(board, "About the task");
    var hits = await FindAsync(board, "task");

    Assert.Equal(6, hits.Count(hit => hit.Kind == "CARD"));
    Assert.Equal("About the task", hits[^1].Name);
  }

  [Theory]
  [InlineData("")]
  [InlineData("%20%00")]
  public async Task WithoutAQuery_ThePagesOpenedLast_ComeBack(string typed)
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var first = await docs.CreateAsync("First");
    var second = await docs.CreateAsync("Second");
    await docs.CreateAsync("Never opened");

    foreach (var page in new[] { first, second })
    {
      using var visited = await docs.SendAsync(HttpMethod.Post, $"/{page.Id}/visit", token: member.AccessToken);
    }

    await docs.ShareAsync(first.Id, "INVITED_ONLY");
    var path = $"/workspaces/{docs.Workspace.Id}/search/names?query={typed}";
    var recent = await Api.SendForAsync<NameHitResponse[]>(HttpMethod.Get, path, member.AccessToken);

    Assert.Equal(["Second"], recent.Select(hit => hit.Name));
  }

  [Fact]
  public async Task AnotherWorkspace_IsNotFound_AndNeverSearched()
  {
    var board = await BoardScope.CreateAsync(Api);
    var elsewhere = await BoardScope.CreateAsync(Api);
    await board.AddCardAsync(board.FirstList.Id, "Payments");

    using var asStranger = await Api.SendAsync(
      HttpMethod.Get,
      $"/workspaces/{board.Workspace.Id}/search/names?query=payments",
      elsewhere.Owner.AccessToken);

    Assert.Equal(HttpStatusCode.NotFound, asStranger.StatusCode);
    Assert.Empty(await FindAsync(elsewhere, "payments"));
  }

  [Fact]
  public async Task AQueryTooLong_IsRefused()
  {
    var board = await BoardScope.CreateAsync(Api);

    using var response = await Api.SendAsync(
      HttpMethod.Get,
      $"/workspaces/{board.Workspace.Id}/search/names?query={new string('a', 101)}",
      board.Owner.AccessToken);

    await ApiAssert.ValidationErrorAsync(response, "Query");
  }

  private async Task<DocPageSummaryResponse> CreatePageAsync(
    BoardScope board,
    string title,
    string? parentId = null,
    string kind = "PAGE") =>
    (await Api.SendForAsync<DocPageResponse>(
      HttpMethod.Post,
      $"{board.ProjectPath}/docs",
      board.Owner.AccessToken,
      new { title, parentId, kind })).Page;

  private Task<NameHitResponse[]> FindAsync(BoardScope board, string typed, string? projectId = null) =>
    FindAsync(board.Workspace.Id, board.Owner.AccessToken, typed, projectId);

  private Task<NameHitResponse[]> FindAsync(string workspaceId, string token, string typed, string? projectId = null) =>
    Api.SendForAsync<NameHitResponse[]>(
      HttpMethod.Get,
      $"/workspaces/{workspaceId}/search/names?query={Uri.EscapeDataString(typed)}{(projectId is null ? "" : $"&projectId={projectId}")}",
      token);
}
