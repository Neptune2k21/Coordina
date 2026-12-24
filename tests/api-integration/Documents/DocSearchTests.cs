using System.Net;
using Coordina.Api.Integration.Tests.Support;
using static Coordina.Api.Integration.Tests.Support.DocNodes;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>Finding a project's pages by what they say.</summary>
public sealed class DocSearchTests(ApiTestApplicationFactory factory) : ApiTest(factory)
{
  [Theory]
  [InlineData("remboursement", "remboursements")]
  [InlineData("REMBOURSEMENTS clients", "remboursements", "clients")]
  [InlineData("cafe", "café")]
  [InlineData("écran", "l'écran")]
  [InlineData("deploy", "deployed")]
  [InlineData("deploying", "deployed")]
  [InlineData("node js", "node", "js")]
  [InlineData("remb", "remboursements")]
  [InlineData("the deploy", "deployed")]
  public async Task AWord_IsFoundInAnyFormAndAnyPlace(string typed, params string[] found)
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.WriteAsync(
      "Notes",
      Paragraph("Les remboursements des clients passent par l'écran du café."),
      Paragraph("Everything is deployed with node.js on Friday."));
    await docs.WriteAsync("Autre chose", Paragraph("Rien à voir ici."));

    var hit = Assert.Single(await docs.SearchAsync(typed));

    Assert.Equal("Notes", hit.Page.Title);
    Assert.All(found, word => Assert.Contains(hit.Found, part => part == word || word == $"l'{part}"));
  }

  [Fact]
  public async Task ATitle_ComesBeforeAHeading_AndAHeadingBeforeTheText()
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.WriteAsync("Text", Paragraph("We talk about pricing here."));
    await docs.WriteAsync("Heading", Heading("Pricing"), Paragraph("We talk about it here."));
    await docs.WriteAsync("Pricing", Paragraph("We talk about it here."));

    var hits = await docs.SearchAsync("pricing");

    Assert.Equal(["Pricing", "Heading", "Text"], hits.Select(hit => hit.Page.Title));
  }

  [Fact]
  public async Task AHeading_IsThePassage_WhenTheTextDoesNotSayIt()
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.WriteAsync("Outline", Heading("Problem"), Heading("Open questions"));
    await docs.WriteAsync("Spec", Heading("Open questions"), Paragraph("Nobody knows yet."));

    var hits = await docs.SearchAsync("question");

    Assert.Equal(2, hits.Length);
    Assert.All(hits, hit => Assert.Equal(["questions"], hit.Found));
  }

  [Fact]
  public async Task EveryWord_MustBeThere_WhateverTheBlock()
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.WriteAsync("Both", Paragraph("Invoices are monthly."), Paragraph("Taxes are not included."));
    await docs.WriteAsync("One", Paragraph("Invoices are monthly."));

    Assert.Equal(["Both"], (await docs.SearchAsync("taxes invoices")).Select(hit => hit.Page.Title));
    Assert.Empty(await docs.SearchAsync("invoices nowhere"));
    Assert.Empty(await docs.SearchAsync("  ?! "));
  }

  [Fact]
  public async Task TheIndex_FollowsWhatIsSavedRenamedAndTrashed()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.WriteAsync("Draft", Paragraph("Old wording"));
    using var saved = await docs.SaveAsync(page.Id, 2, [Paragraph("Fresh sentence")]);
    saved.EnsureSuccessStatusCode();
    using var renamed = await docs.SendAsync(HttpMethod.Patch, $"/{page.Id}", new { title = "Handbook" });
    renamed.EnsureSuccessStatusCode();

    Assert.Empty(await docs.SearchAsync("wording"));
    Assert.Empty(await docs.SearchAsync("draft"));
    Assert.Single(await docs.SearchAsync("fresh"));
    Assert.Single(await docs.SearchAsync("handbook"));

    using var trashed = await docs.SendAsync(HttpMethod.Delete, $"/{page.Id}");
    trashed.EnsureSuccessStatusCode();
    Assert.Empty(await docs.SearchAsync("fresh"));
  }

  [Fact]
  public async Task PagesNotSharedWithAMember_AreNotFound_NorAPageTheyAreMentionedIn()
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var secret = await docs.WriteAsync("Salaries", Paragraph("The payroll budget"));
    await docs.ShareAsync(secret.Id, "INVITED_ONLY");
    await docs.WriteAsync("Plan", Paragraph(Text("See "), Mention("page", secret.Id, "Salaries")));

    Assert.Single(await docs.SearchAsync("payroll"));
    Assert.Empty(await docs.SearchAsync("payroll", member.AccessToken));
    Assert.Empty(await docs.SearchAsync("salaries", member.AccessToken));
    Assert.Empty(await docs.SearchAsync("salareis", member.AccessToken));
  }

  [Fact]
  public async Task ATypo_ProposesTheTitlesItIsCloseTo()
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.WriteAsync("Launch checklist", Paragraph("Book the booth."));

    var hit = Assert.Single(await docs.SearchAsync("lanuch"));

    Assert.Equal("Launch checklist", hit.Page.Title);
    Assert.Empty(hit.Excerpt);
  }

  [Fact]
  public async Task APageLongerThanTheIndex_IsStillSaved_AndFoundByItsStart()
  {
    var docs = await DocScope.CreateAsync(Api);
    var random = new Random(7);
    var words = Enumerable.Range(0, 60_000)
      .Select(_ => string.Concat(Enumerable.Range(0, 9).Select(_ => (char)('a' + random.Next(26)))))
      .Prepend("beginning")
      .Append("ending");

    await docs.WriteAsync("Long", [.. words.Chunk(200).Select(chunk => Paragraph(string.Join(' ', chunk)))]);

    Assert.Single(await docs.SearchAsync("beginning"));
    Assert.Empty(await docs.SearchAsync("ending"));
  }

  [Fact]
  public async Task Search_RefusesOutsidersAndQueriesTooLong()
  {
    var docs = await DocScope.CreateAsync(Api);
    var outsider = await Api.RegisterAsync();

    using var hidden = await docs.SendAsync(HttpMethod.Get, "/search?query=a", token: outsider.AccessToken);
    using var tooLong = await docs.SendAsync(HttpMethod.Get, $"/search?query={new string('a', 101)}");

    Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
  }
}
