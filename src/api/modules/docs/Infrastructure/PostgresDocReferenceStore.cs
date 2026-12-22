using Coordina.Api.Core.Persistence;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class PostgresDocReferenceStore(CoordinaDbContext dbContext) : IDocReferenceStore
{
  private DbSet<DocReferenceEntity> References => dbContext.Set<DocReferenceEntity>();

  public async Task ReplaceAsync(
    Guid pageId,
    IReadOnlyList<DocReference> references,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(references);

    var current = await References.AsNoTracking()
      .Where(reference => reference.PageId == pageId)
      .OrderBy(reference => reference.Position)
      .ToArrayAsync(cancellationToken);

    if (current.Select(ToReference).SequenceEqual(references))
    {
      return;
    }

    await References.Where(reference => reference.PageId == pageId).ExecuteDeleteAsync(cancellationToken);

    References.AddRange(references.Select((reference, position) => new DocReferenceEntity
    {
      PageId = pageId,
      Position = position,
      Kind = reference.Kind,
      TargetId = reference.TargetId,
      Excerpt = reference.Excerpt,
      IsDecision = reference.Decision is not null,
      DecidedOn = reference.Decision?.DecidedOn,
      DecidedById = reference.Decision?.DecidedById
    }));
    await dbContext.SaveChangesAsync(cancellationToken);
  }

  public async Task<IReadOnlyList<DocBacklink>> ListAsync(
    Guid projectId,
    DocReferenceKind kind,
    Guid targetId,
    CancellationToken cancellationToken)
  {
    var found = await References.AsNoTracking()
      .Where(reference => reference.TargetId == targetId
        && reference.Kind == kind
        && reference.Page!.ProjectId == projectId
        && reference.Page.TrashedAt == null)
      .OrderBy(reference => reference.PageId)
      .ThenBy(reference => reference.Position)
      .ToArrayAsync(cancellationToken);

    return [.. found.Select(entity => new DocBacklink(entity.PageId, entity.Excerpt, ToReference(entity).Decision))];
  }

  private static DocReference ToReference(DocReferenceEntity entity) =>
    new(
      entity.Kind,
      entity.TargetId,
      entity.Excerpt,
      entity.IsDecision ? new DocDecision(entity.DecidedOn, entity.DecidedById) : null);
}
