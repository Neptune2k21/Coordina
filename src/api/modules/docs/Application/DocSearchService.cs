using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Search;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// Searches only among the pages the user can read, so nothing in the answer,
/// its order included, tells of the others. When no page says it as typed, a
/// title a typo away is proposed.
/// </summary>
internal sealed class DocSearchService(
  IDocSearchStore search,
  IDocFinder finder,
  DocContextLoader contexts) : IDocSearchService
{
  public const int Limit = 20;

  public async Task<Result<IReadOnlyList<DocSearchHitResponse>>> FindAsync(
    Guid workspaceId,
    Guid projectId,
    string? query,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var errors = new ValidationErrors().MaxLength("Query", query, "Query", NameQuery.MaxLength);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var loaded = await contexts.LoadAsync(workspaceId, projectId, userId, false, cancellationToken);

    if (!loaded.IsSuccess)
    {
      return loaded.Error;
    }

    if (NameQuery.ParseWords(query) is not { } wanted)
    {
      return Result.Success<IReadOnlyList<DocSearchHitResponse>>([]);
    }

    var context = loaded.Value;
    var readable = context.Tree.Live
      .Where(page => page.Kind == DocPageKind.Page && context.Permissions.CanView(page.Id))
      .Select(page => page.Id)
      .ToArray();
    var matches = await search.FindAsync(readable, wanted.Words, Limit, cancellationToken);

    if (matches.Count == 0)
    {
      var titles = await finder.FindByTitleAsync([context.Access], userId, wanted.WithTypos(), cancellationToken);
      matches = [.. titles
        .Where(found => wanted.WithTypos().RankOf(found.Page.Title) is not null)
        .Take(Limit)
        .Select(found => new DocTextMatch(found.Page.Id, []))];
    }

    return Result.Success<IReadOnlyList<DocSearchHitResponse>>(
      [.. matches.Select(match => new DocSearchHitResponse(
        DocResponseMapper.ToSummary(context, context.Tree.Find(match.PageId)!),
        context.Tree.TitlesAbove(match.PageId),
        [.. match.Excerpt.Select(part => new DocExcerptPartResponse(part.Text, part.IsMatch))]))]);
  }
}
