using System.Text.Json;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocContentRulesTests
{
  [Fact]
  public void EveryTemplate_IsAValidDocument()
  {
    var documents = DocTemplateCatalog.All
      .Select(template => template.Document)
      .Append(DocTemplateCatalog.Blank());

    Assert.All(documents, document => Assert.False(
      DocContentRules.Validate(JsonElement.Parse(document.ToJsonString()), DocContentRules.SchemaVersion).HasErrors));
  }

  [Fact]
  public void EveryTemplate_HasAPhosphorIcon() =>
    Assert.All(DocTemplateCatalog.All, template => Assert.True(DocRules.IsIcon(template.Icon), template.Icon));

  [Fact]
  public void Validate_RefusesNestingPastTheLimit()
  {
    var depth = DocContentRules.MaxDepth;
    var json = string.Concat(Enumerable.Repeat("""{"type":"n","content":[""", depth)) + string.Concat(Enumerable.Repeat("]}", depth));
    var document = $$"""{"type":"doc","content":[{{json}}]}""";

    var errors = DocContentRules.Validate(
      JsonElement.Parse(document, new JsonDocumentOptions { MaxDepth = 512 }),
      DocContentRules.SchemaVersion);

    Assert.True(errors.Contains("Content"));
  }
}
