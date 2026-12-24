using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Modules.Projects.Infrastructure;
using NpgsqlTypes;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageEntity
{
  public Guid Id { get; set; }
  public Guid ProjectId { get; set; }
  public Guid? ParentId { get; set; }
  public DocPageKind Kind { get; set; }
  public required string Title { get; set; }
  public string? Icon { get; set; }
  public string? Cover { get; set; }
  public DocPageWidth Width { get; set; }
  public DocPageAccess Access { get; set; }
  public int Position { get; set; }
  public int Revision { get; set; }
  public string? Content { get; set; }
  /// <summary>The text of the document's headings, for the search.</summary>
  public string Headings { get; set; } = string.Empty;
  /// <summary>The rest of its text, for the search.</summary>
  public string Body { get; set; } = string.Empty;
  public NpgsqlTsVector? SearchWords { get; set; }
  public Guid CreatedById { get; set; }
  public DateTimeOffset CreatedAt { get; set; }
  public Guid UpdatedById { get; set; }
  public DateTimeOffset UpdatedAt { get; set; }
  public DateTimeOffset? TrashedAt { get; set; }
  public Guid? TrashedWithId { get; set; }

  public ProjectEntity? Project { get; set; }
  public DocPageEntity? Parent { get; set; }
}
