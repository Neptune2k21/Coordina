using System.Net;
using Coordina.Api.Integration.Tests.Support;
using static Coordina.Api.Integration.Tests.Support.DocNodes;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>What a card, a page or a person is mentioned in.</summary>
public sealed class DocBacklinkTests(ApiTestApplicationFactory factory) : ApiTest(factory)
{
  private readonly string _card = Guid.NewGuid().ToString();

  [Fact]
  public async Task ACard_ListsThePagesThatMentionItWithTheirSentences()
  {
    var docs = await DocScope.CreateAsync(Api);
    var spec = await docs.CreateAsync("Checkout spec");
    var other = await docs.CreateAsync("Other");

    using var saved = await docs.SaveAsync(
      spec.Id,
      Paragraph(Text("Ships with "), Mention("card", _card, "Payments"), Text(" first.")),
      Paragraph(Text("Then "), Mention("card", _card, "Payments"), Text(" again.")));
    using var unrelated = await docs.SaveAsync(other.Id, Paragraph(Mention("card", Guid.NewGuid().ToString(), "Search")));
    var backlink = Assert.Single(await BacklinksAsync(docs, "CARD", _card));

    Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
    Assert.Equal("Checkout spec", backlink.Page.Title);
    Assert.Equal(["Ships with Payments first.", "Then Payments again."], backlink.Excerpts);
    Assert.Empty(backlink.Decisions);
  }

  [Fact]
  public async Task Backlinks_FollowEachSave()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");
    using var first = await docs.SaveAsync(page.Id, Paragraph(Mention("card", _card, "Payments")));
    var before = await BacklinksAsync(docs, "CARD", _card);

    using var second = await docs.SaveAsync(page.Id, 2, [Paragraph(Text("No more cards."))]);

    Assert.Single(before);
    Assert.Empty(await BacklinksAsync(docs, "CARD", _card));
  }

  [Fact]
  public async Task ARefusedSave_LeavesTheBacklinksAsTheyWere()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");
    using var first = await docs.SaveAsync(page.Id, Paragraph(Mention("card", _card, "Payments")));

    using var stale = await docs.SaveAsync(page.Id, Paragraph(Text("From an old copy.")));

    Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
    Assert.Single(await BacklinksAsync(docs, "CARD", _card));
  }

  [Fact]
  public async Task ADecision_ComesWithItsDateAndAuthor()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Decisions");

    using var saved = await docs.SaveAsync(
      page.Id,
      Decision("2027-03-04", docs.Owner.User.Id, Text("Pay by card only, in "), Mention("card", _card, "Payments")));
    var backlink = Assert.Single(await BacklinksAsync(docs, "CARD", _card));

    var decision = Assert.Single(backlink.Decisions);
    Assert.Equal("Pay by card only, in Payments", decision.Text);
    Assert.Equal(new DateOnly(2027, 3, 4), decision.DecidedOn);
    Assert.Equal(docs.Owner.User.Id, decision.DecidedById);
    Assert.Empty(backlink.Excerpts);
  }

  [Fact]
  public async Task PagesAReaderMayNotSee_StayHidden()
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var secret = await docs.CreateAsync("Secret", access: "INVITED_ONLY");
    var open = await docs.CreateAsync("Open");
    using var fromSecret = await docs.SaveAsync(secret.Id, Paragraph(Mention("card", _card, "Payments")));
    using var fromOpen = await docs.SaveAsync(
      open.Id,
      Paragraph(Mention("card", _card, "Payments"), Text(" is in "), Mention("page", secret.Id, "Secret")));

    using var toSecret = await docs.SendAsync(HttpMethod.Get, Path("PAGE", secret.Id), token: member.AccessToken);
    var asMember = await BacklinksAsync(docs, "CARD", _card, member.AccessToken);

    Assert.Equal(HttpStatusCode.NotFound, toSecret.StatusCode);
    Assert.Equal(["Open"], asMember.Select(backlink => backlink.Page.Title));
    // Not even its title, had an editor written it.
    Assert.Equal(["Payments is in a page"], asMember[0].Excerpts);
    Assert.Equal(["Open"], (await BacklinksAsync(docs, "PAGE", secret.Id)).Select(backlink => backlink.Page.Title));
    Assert.Equal(2, (await BacklinksAsync(docs, "CARD", _card)).Length);
  }

  [Fact]
  public async Task ATrashedPage_LeavesTheBacklinksUntilRestored()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");
    using var saved = await docs.SaveAsync(page.Id, Paragraph(Mention("person", docs.Owner.User.Id, "Owner")));

    using var trashed = await docs.SendAsync(HttpMethod.Delete, $"/{page.Id}");
    var whileTrashed = await BacklinksAsync(docs, "PERSON", docs.Owner.User.Id);
    using var restored = await docs.SendAsync(HttpMethod.Post, $"/{page.Id}/restore");

    Assert.Empty(whileTrashed);
    Assert.Single(await BacklinksAsync(docs, "PERSON", docs.Owner.User.Id));
  }

  [Fact]
  public async Task ACopy_MentionsWhatThePageDoes()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    using var saved = await docs.SaveAsync(page.Id, Paragraph(Mention("card", _card, "Payments")));

    using var copied = await docs.SendAsync(HttpMethod.Post, $"/{page.Id}/duplicate");

    Assert.Equal(2, (await BacklinksAsync(docs, "CARD", _card)).Length);
  }

  [Fact]
  public async Task AnotherProject_SeesNothing()
  {
    var docs = await DocScope.CreateAsync(Api);
    var elsewhere = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    using var saved = await docs.SaveAsync(page.Id, Paragraph(Mention("card", _card, "Payments")));

    using var asStranger = await docs.SendAsync(HttpMethod.Get, Path("CARD", _card), token: elsewhere.Owner.AccessToken);

    Assert.Equal(HttpStatusCode.NotFound, asStranger.StatusCode);
    Assert.Empty(await BacklinksAsync(elsewhere, "CARD", _card));
  }

  [Theory]
  [InlineData("?kind=TEAM&targetId=0197a3c0-0000-7000-8000-000000000000", "Kind")]
  [InlineData("?targetId=0197a3c0-0000-7000-8000-000000000000", "Kind")]
  [InlineData("?kind=CARD", "TargetId")]
  public async Task AnIncompleteQuestion_IsRefused(string query, string field)
  {
    var docs = await DocScope.CreateAsync(Api);

    using var response = await docs.SendAsync(HttpMethod.Get, $"/backlinks{query}");

    await ApiAssert.ValidationErrorAsync(response, field);
  }

  private static string Path(string kind, string targetId) => $"/backlinks?kind={kind}&targetId={targetId}";

  private static Task<DocBacklinkResponse[]> BacklinksAsync(DocScope docs, string kind, string targetId, string? token = null) =>
    docs.SendForAsync<DocBacklinkResponse[]>(HttpMethod.Get, Path(kind, targetId), token: token);
}
