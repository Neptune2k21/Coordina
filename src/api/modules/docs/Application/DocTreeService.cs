using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed class DocTreeService(
  IDocPageStore pages,
  IDocFileStore files,
  DocContextLoader contexts,
  TimeProvider clock) : IDocTreeService
{
  private const string CopySuffix = " (copy)";

  public async Task<Result<DocPageSummaryResponse>> MoveAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    MoveDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    if (request.Position < 0)
    {
      return Error.Validation("Position", "Position must be 0 or more.");
    }

    return await RunOnLivePageAsync(workspaceId, projectId, pageId, userId, DocPermission.Edit, async (context, _, token) =>
    {
      var tree = context.Tree;

      if (request.ParentId is { } parentId && tree.IsWithin(parentId, pageId))
      {
        return Error.Validation("ParentId", "A page cannot move into itself or one of its subpages.");
      }

      if ((context.ParentRefusal(request.ParentId) ?? DocRules.ParentProblem(tree, request.ParentId, tree.Height(pageId))) is { } problem)
      {
        return problem;
      }

      var position = context.PositionAmongAll(request.ParentId, pageId, request.Position);
      await pages.PlaceAsync(tree.Place(pageId, request.ParentId, position), token);
      return await SummaryAsync(projectId, pageId, context.Permissions.Of(pageId)!.Value, token);
    }, cancellationToken);
  }

  public async Task<Result<DocPageSummaryResponse>> DuplicateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken) =>
    await RunOnLivePageAsync(workspaceId, projectId, pageId, userId, DocPermission.View, async (context, page, token) =>
    {
      if (context.ParentRefusal(page.ParentId) is { } refusal)
      {
        return refusal;
      }

      // Only what the user can see is copied; the copies are theirs.
      var subtree = context.Tree.LiveSubtree(pageId).Where(entry => context.Permissions.CanView(entry.Id)).ToList();
      var contents = await pages.FindContentsAsync([.. subtree.Select(entry => entry.Id)], token);
      var copies = subtree.ToDictionary(entry => entry.Id, _ => Guid.NewGuid());
      var fileCopies = DocFileCopies.For(await files.ListAsync(copies.Keys, token), copies, contents, subtree);
      var (position, shifts) = context.Tree.MakeRoom(page.ParentId, page.Position + 1);
      var inserts = subtree.Select(entry => new DocPageInsert(
        copies[entry.Id],
        entry.Id == pageId ? page.ParentId : copies[entry.ParentId!.Value],
        entry.Kind,
        entry.Id == pageId ? CopyTitle(entry.Title) : entry.Title,
        entry.Icon,
        fileCopies.Rewrite(entry.Cover),
        entry.Width,
        entry.Access,
        entry.Id == pageId ? position : entry.Position,
        fileCopies.Rewrite(contents.GetValueOrDefault(entry.Id))));

      await pages.InsertAsync(projectId, [.. inserts], shifts, userId, clock.GetUtcNow(), token);
      await files.InsertAsync(fileCopies.Files, token);
      return await SummaryAsync(projectId, copies[pageId], DocPermission.Manage, token);
    }, cancellationToken);

  public async Task<Result> TrashAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken) =>
    await RunOnLivePageAsync(workspaceId, projectId, pageId, userId, DocPermission.Edit, async (context, _, token) =>
    {
      await pages.TrashAsync(
        [.. context.Tree.LiveSubtree(pageId).Select(page => page.Id)],
        pageId,
        context.Tree.Remove(pageId),
        clock.GetUtcNow(),
        token);

      return Result.Success(true);
    }, cancellationToken);

  public async Task<Result<IReadOnlyList<DocPageSummaryResponse>>> ListTrashAsync(
    Guid workspaceId,
    Guid projectId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var context = await contexts.LoadAsync(workspaceId, projectId, userId, false, cancellationToken);

    if (!context.IsSuccess)
    {
      return context.Error;
    }

    return Result.Success<IReadOnlyList<DocPageSummaryResponse>>(
      [.. context.Value.Tree.TrashRoots()
        .Where(page => context.Value.Permissions.CanView(page.Id))
        .Select(page => DocResponseMapper.ToSummary(context.Value, page))]);
  }

  public async Task<Result<DocPageSummaryResponse>> RestoreAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken) =>
    await RunOnTrashRootAsync(workspaceId, projectId, pageId, userId, DocPermission.Edit, async (context, page, token) =>
    {
      var tree = context.Tree;
      var parentId = page.ParentId is { } parent
        && DocRules.ParentProblem(tree, parent, tree.TrashedHeight(pageId)) is null
          ? page.ParentId
          : null;
      var (position, shifts) = tree.MakeRoom(parentId, null);

      await pages.RestoreAsync(
        [.. tree.TrashedWith(pageId).Select(entry => entry.Id)],
        [.. shifts, new DocPlacement(pageId, parentId, position)],
        token);

      return await SummaryAsync(projectId, pageId, context.Permissions.Of(pageId)!.Value, token);
    }, cancellationToken);

  public async Task<Result> DeleteAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken) =>
    await RunOnTrashRootAsync(workspaceId, projectId, pageId, userId, DocPermission.Manage, async (context, _, token) =>
    {
      var deleted = context.Tree.TrashedWith(pageId).Select(entry => entry.Id).ToHashSet();
      var detached = deleted
        .SelectMany(context.Tree.Children)
        .Where(child => !deleted.Contains(child.Id))
        .Select(child => child.Id);

      await pages.DeleteAsync(deleted, [.. detached], token);
      return Result.Success(true);
    }, cancellationToken);

  private static string CopyTitle(string title) =>
    title.Length + CopySuffix.Length > DocRules.MaxTitleLength
      ? string.Concat(title.AsSpan(0, DocRules.MaxTitleLength - CopySuffix.Length), CopySuffix)
      : title + CopySuffix;

  private async Task<Result<DocPageSummaryResponse>> SummaryAsync(
    Guid projectId,
    Guid pageId,
    DocPermission permission,
    CancellationToken cancellationToken)
  {
    var page = await pages.FindAsync(projectId, pageId, cancellationToken);

    return page is null ? Error.NotFound() : Result.Success(DocResponseMapper.ToSummary(page, permission));
  }

  /// <summary>Runs a tree change on a live page the user has <paramref name="needed"/> on, under the project's lock.</summary>
  private async Task<Result<T>> RunOnLivePageAsync<T>(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    DocPermission needed,
    Func<DocContext, DocPage, CancellationToken, Task<Result<T>>> change,
    CancellationToken cancellationToken) =>
    await RunLockedAsync(workspaceId, projectId, pageId, userId, needed, async (context, page, token) =>
      page.IsTrashed
        ? Error.Conflict(DocPageService.TrashedMessage)
        : await change(context, page, token), cancellationToken);

  /// <summary>Same as <see cref="RunOnLivePageAsync{T}"/>, for a page put in the trash itself.</summary>
  private async Task<Result<T>> RunOnTrashRootAsync<T>(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    DocPermission needed,
    Func<DocContext, DocPage, CancellationToken, Task<Result<T>>> change,
    CancellationToken cancellationToken) =>
    await RunLockedAsync(workspaceId, projectId, pageId, userId, needed, async (context, page, token) =>
      page switch
      {
        { IsTrashed: false } => Error.Conflict("This page is not in the trash."),
        _ when page.TrashedWithId != pageId =>
          Error.Conflict("This page went to the trash with a page above it. Restore or delete that one."),
        _ => await change(context, page, token)
      }, cancellationToken);

  private async Task<Result<T>> RunLockedAsync<T>(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    DocPermission needed,
    Func<DocContext, DocPage, CancellationToken, Task<Result<T>>> change,
    CancellationToken cancellationToken) =>
    await pages.RunExclusiveAsync(
      projectId,
      async token =>
      {
        var context = await contexts.LoadAsync(workspaceId, projectId, userId, true, token);

        if (!context.IsSuccess)
        {
          return context.Error;
        }

        var page = context.Value.Require(
          pageId,
          needed,
          needed == DocPermission.Manage
            ? "Only the page's author or the project's owners can delete it for good."
            : null);

        return page.IsSuccess ? await change(context.Value, page.Value, token) : page.Error;
      },
      cancellationToken);
}
