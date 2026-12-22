using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed class DocBacklinkService(
  IDocReferenceStore references,
  DocContextLoader contexts) : IDocBacklinkService
{
  public const int MaxExcerpts = 3;

  public async Task<Result<IReadOnlyList<DocBacklinkResponse>>> ListAsync(
    Guid workspaceId,
    Guid projectId,
    string? kind,
    Guid? targetId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var errors = new ValidationErrors()
      .RequiredCode<DocReferenceKind>("Kind", kind, "Kind", out var wanted)
      .AddIf(targetId is null, "TargetId", "Target id is required.");

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var loaded = await contexts.LoadAsync(workspaceId, projectId, userId, false, cancellationToken);

    if (!loaded.IsSuccess)
    {
      return loaded.Error;
    }

    var context = loaded.Value;

    // Whoever may not see a page does not learn that it exists from its backlinks.
    if (wanted == DocReferenceKind.Page && !context.Permissions.CanView(targetId!.Value))
    {
      return Error.NotFound();
    }

    var backlinks = await references.ListAsync(projectId, wanted!.Value, targetId!.Value, cancellationToken);

    return Result.Success<IReadOnlyList<DocBacklinkResponse>>(
      [.. backlinks
        .Where(backlink => backlink.PageId != targetId && context.Permissions.CanView(backlink.PageId))
        .GroupBy(backlink => backlink.PageId)
        .Select(page => (Page: context.Tree.Find(page.Key)!, Mentions: page.ToList()))
        .OrderByDescending(entry => entry.Page.UpdatedAt)
        .Select(entry => new DocBacklinkResponse(
          DocResponseMapper.ToSummary(context, entry.Page),
          [.. entry.Mentions
            .Where(mention => mention.Decision is null && mention.Excerpt.Length > 0)
            .Select(mention => mention.Excerpt)
            .Distinct()
            .Take(MaxExcerpts)],
          [.. entry.Mentions
            .Where(mention => mention.Decision is not null)
            .Select(mention => new DocDecisionResponse(
              mention.Excerpt,
              mention.Decision!.DecidedOn,
              mention.Decision.DecidedById))]))]);
  }
}
