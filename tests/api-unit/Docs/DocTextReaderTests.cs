using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocTextReaderTests
{
  [Fact]
  public void Read_PutsEachBlockOnALine_AndHeadingsApart()
  {
    var text = DocTextReader.Read("""
      {"type":"doc","content":[
        {"type":"heading","content":[{"type":"text","text":"Goals"}]},
        {"type":"paragraph","content":[
          {"type":"text","text":"Ship be"},{"type":"text","text":"fore","marks":[{"type":"bold"}]},
          {"type":"hardBreak"},{"type":"mention","attrs":{"kind":"card","label":"Checkout"}}]},
        {"type":"paragraph"},
        {"type":"bulletList","content":[{"type":"listItem","content":[
          {"type":"paragraph","content":[{"type":"text","text":"one"}]}]}]},
        {"type":"file","attrs":{"name":"budget.pdf"}}]}
      """);

    Assert.Equal("Goals", text.Headings);
    Assert.Equal("Ship before Checkout\none\nbudget.pdf", text.Body);
  }

  [Fact]
  public void Read_NeverNamesAMentionedPage()
  {
    var text = DocTextReader.Read("""
      {"type":"doc","content":[{"type":"paragraph","content":[
        {"type":"text","text":"See "},{"type":"mention","attrs":{"kind":"page","label":"Salaries"}}]}]}
      """);

    Assert.Equal("See", text.Body);
  }

  [Fact]
  public void Read_LeavesOutControlCharactersAndWhatIsTooLong()
  {
    var tooLong = new string('a', DocText.MaxLength - 1) + "😀";

    Assert.Equal("ab", BodyOf("a\\u0001b"));
    Assert.Equal(DocText.MaxLength - 1, BodyOf(tooLong).Length);
    Assert.Equal(DocText.Empty, DocTextReader.Read(null));
  }

  private static string BodyOf(string text) =>
    DocTextReader.Read($$"""{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"{{text}}"}]}]}""").Body;
}
