using System.Text.Json;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocReferencesTests
{
  private const string Id = "0197a3c0-1111-7000-8000-000000000001";

  [Fact]
  public void AMention_KeepsTheTextOfItsBlockOnly()
  {
    var list = Node("bulletList", Node("listItem", Paragraph(Text("Elsewhere"))), Node("listItem", Paragraph(Text("Ask  "), Mention("person", Id, "Sam"))));

    Assert.Equal([new DocReference(DocReferenceKind.Person, Guid.Parse(Id), "Ask Sam", null)], Of(list));
  }

  [Fact]
  public void TheSameMentionTwiceInABlock_CountsOnce() =>
    Assert.Single(Of(Paragraph(Mention("card", Id, "Pay"), Mention("card", Id, "Pay"))));

  [Fact]
  public void ALongBlock_IsCutToTheLimitWithoutBreakingACharacter()
  {
    // Emoji take two chars each; the odd one before them puts the cut inside a pair.
    var text = "x" + string.Concat(Enumerable.Repeat("🚀", 300));
    var reference = Assert.Single(Of(Paragraph(Text(text), Mention("card", Id, "Pay"))));

    Assert.InRange(reference.Excerpt.Length, DocReferences.MaxExcerptLength - 1, DocReferences.MaxExcerptLength);
    Assert.EndsWith("🚀…", reference.Excerpt, StringComparison.Ordinal);
  }

  [Fact]
  public void AMilestonesCardList_CountsAsAMentionOfTheMilestone()
  {
    var ofMilestone = new { type = "cardList", attrs = new { milestoneId = (string?)Id } };
    var ofNothing = new { type = "cardList", attrs = new { milestoneId = (string?)null } };

    Assert.Equal([new DocReference(DocReferenceKind.Card, Guid.Parse(Id), string.Empty, null)], Of(ofMilestone));
    Assert.Empty(Of(ofNothing));
  }

  [Fact]
  public void PastTheLimit_MentionsAreLeftOut()
  {
    var mentions = Enumerable.Range(0, DocReferences.MaxPerPage + 5)
      .Select(_ => Paragraph(Mention("card", Guid.NewGuid().ToString(), "Pay")))
      .ToArray();

    Assert.Equal(DocReferences.MaxPerPage, Of(mentions).Count);
  }

  [Theory]
  [InlineData("""{"type":"mention","attrs":{"kind":"team","id":"0197a3c0-1111-7000-8000-000000000001"}}""")]
  [InlineData("""{"type":"mention","attrs":{"kind":"card","id":"javascript:alert(1)"}}""")]
  [InlineData("""{"type":"mention"}""")]
  [InlineData("""{"type":"cardList","attrs":{"listId":"todo"}}""")]
  [InlineData("""{"type":"decision","attrs":{"date":"4 March"}}""")]
  [InlineData("""{"type":"decision","attrs":{"authorId":7}}""")]
  public void ANodeThatPointsNowhere_IsRefused(string node) => Assert.True(IsRefused(node));

  [Theory]
  [InlineData("""{"type":"mention","attrs":{"kind":"page","id":"0197a3c0-1111-7000-8000-000000000001","label":""}}""")]
  [InlineData("""{"type":"cardList"}""")]
  [InlineData("""{"type":"decision","attrs":{"date":"2027-03-04","authorId":null}}""")]
  public void ANodeThatPointsAtSomething_IsAccepted(string node) => Assert.False(IsRefused(node));

  private static IReadOnlyList<DocReference> Of(params object[] nodes) =>
    DocReferences.Of(JsonSerializer.Serialize(Node("doc", nodes)));

  private static bool IsRefused(string node) =>
    DocContentRules.Validate(
      JsonSerializer.SerializeToElement(Node("doc", JsonElement.Parse(node))),
      DocContentRules.SchemaVersion).HasErrors;

  private static object Node(string type, params object[] content) => new { type, content };

  private static object Paragraph(params object[] content) => Node("paragraph", content);

  private static object Text(string text) => new { type = "text", text };

  private static object Mention(string kind, string id, string label) =>
    new { type = "mention", attrs = new { kind, id, label } };
}
