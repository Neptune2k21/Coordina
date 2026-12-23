using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Text;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed class DocPageService(
  IDocPageStore pages,
  IDocFileStore files,
  DocContextLoader contexts,
  TimeProvider clock) : IDocPageService
{
  public const string TrashedMessage = "This page is in the trash. Restore it to change it.";

  public IReadOnlyList<DocTemplateResponse> ListTemplates() =>
    [.. DocTemplateCatalog.All.Select(DocResponseMapper.ToResponse)];

  public async Task<Result<DocTreeResponse>> GetTreeAsync(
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

    var visible = context.Value.Permissions;
    var favourites = await pages.ListFavouriteIdsAsync(userId, projectId, cancellationToken);
    var recent = await pages.ListRecentIdsAsync(userId, [projectId], DocRules.RecentLimit, cancellationToken);

    return Result.Success(new DocTreeResponse(
      [.. InTreeOrder(context.Value, null).Select(page => DocResponseMapper.ToSummary(context.Value, page))],
      [.. favourites.Where(visible.CanView)],
      [.. recent.Where(visible.CanView)]));
  }

  public async Task<Result<DocPageResponse>> GetAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var page = await RequireAsync(workspaceId, projectId, pageId, userId, DocPermission.View, false, cancellationToken);

    return page.IsSuccess
      ? Result.Success(DocResponseMapper.ToResponse(
        page.Value.Page,
        page.Value.Permission,
        await pages.FindContentAsync(pageId, cancellationToken)))
      : page.Error;
  }

  public async Task<Result<DocPageResponse>> CreateAsync(
    Guid workspaceId,
    Guid projectId,
    CreateDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var errors = DocRules.ValidateDetails(request.Title, request.Icon)
      .Code<DocPageKind>("Kind", request.Kind, "Kind", out var kind)
      .Code<DocTemplate>("Template", request.Template, "Template", out var template)
      .Code<DocPageAccess>("Access", request.Access, "Access", out var access)
      .AddIf(request.Position < 0, "Position", "Position must be 0 or more.")
      .AddIf(
        kind == DocPageKind.Folder && template is not null,
        "Template",
        "Only pages have a template; folders have no document.");

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    return await pages.RunExclusiveAsync(
      projectId,
      async token =>
      {
        var context = await contexts.LoadAsync(workspaceId, projectId, userId, true, token);

        return context.IsSuccess
          ? await CreateUnderLockAsync(context.Value, projectId, request, kind ?? DocPageKind.Page, template, access, userId, token)
          : context.Error;
      },
      cancellationToken);
  }

  public async Task<Result<DocPageSummaryResponse>> UpdateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    UpdateDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var errors = DocRules.ValidateDetails(request.Title, request.Icon)
      .Code<DocPageWidth>("Width", request.Width, "Width", out var width)
      .MaxLength("Cover", request.Cover, "Cover", DocCover.MaxLength)
      .AddIf(
        request is { Title: null, Icon: null, Width: null, Cover: null },
        "Title",
        "Change the title, the icon, the cover or the width.");

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var found = await RequireAsync(workspaceId, projectId, pageId, userId, DocPermission.Edit, true, cancellationToken);

    if (!found.IsSuccess)
    {
      return found.Error;
    }

    var (page, permission) = found.Value;

    if (page.IsTrashed)
    {
      return Error.Conflict(TrashedMessage);
    }

    var cover = TextNormalizer.TrimToNull(request.Cover);

    if (cover is not null && !await IsCoverOfAsync(projectId, pageId, cover, cancellationToken))
    {
      return Error.Validation(
        "Cover",
        "Cover must be a gradient (gradient:moss, sky, dusk, sand, rose or slate) or an image of this page (file:{id}).");
    }

    await pages.UpdateDetailsAsync(
      pageId,
      request.Title?.Trim() ?? page.Title,
      request.Icon is null ? page.Icon : TextNormalizer.TrimToNull(request.Icon),
      request.Cover is null ? page.Cover : cover,
      width ?? page.Width,
      userId,
      clock.GetUtcNow(),
      cancellationToken);

    if (request.Cover is not null && cover != page.Cover)
    {
      await TrackFilesAsync(pageId, await pages.FindContentAsync(pageId, cancellationToken), cover, cancellationToken);
    }

    var updated = await pages.FindAsync(projectId, pageId, cancellationToken);

    return updated is null ? Error.NotFound() : Result.Success(DocResponseMapper.ToSummary(updated, permission));
  }

  public async Task<Result<DocContentSavedResponse>> SaveContentAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    SaveDocContentRequest request,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var errors = DocContentRules.Validate(request.Content, request.SchemaVersion)
      .AddIf(request.BaseRevision is null, "BaseRevision", "Base revision is required.");

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var found = await RequireAsync(workspaceId, projectId, pageId, userId, DocPermission.Edit, true, cancellationToken);

    if (!found.IsSuccess)
    {
      return found.Error;
    }

    if (Unwritable(found.Value.Page) is { } conflict)
    {
      return conflict;
    }

    var content = request.Content!.Value.GetRawText();
    var savedAt = clock.GetUtcNow();
    var saved = await pages.SaveContentAsync(
      pageId,
      content,
      request.BaseRevision!.Value,
      userId,
      savedAt,
      cancellationToken);

    if (saved)
    {
      await TrackFilesAsync(pageId, content, found.Value.Page.Cover, cancellationToken);
    }

    return saved
      ? Result.Success(new DocContentSavedResponse(request.BaseRevision.Value + 1, userId, savedAt))
      : Error.Conflict("This page changed since you opened it. Reload it to see the latest version.");
  }

  public async Task<Result> RecordVisitAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var page = await RequireAsync(workspaceId, projectId, pageId, userId, DocPermission.View, false, cancellationToken);

    if (!page.IsSuccess)
    {
      return page.Error;
    }

    await pages.RecordVisitAsync(userId, pageId, clock.GetUtcNow(), cancellationToken);
    return Result.Success();
  }

  public async Task<Result> SetFavouriteAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    bool isFavourite,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var page = await RequireAsync(workspaceId, projectId, pageId, userId, DocPermission.View, false, cancellationToken);

    if (!page.IsSuccess)
    {
      return page.Error;
    }

    if (isFavourite && page.Value.Page.IsTrashed)
    {
      return Error.Conflict(TrashedMessage);
    }

    await pages.SetFavouriteAsync(userId, pageId, isFavourite, clock.GetUtcNow(), cancellationToken);
    return Result.Success();
  }

  private async Task<Result<DocPageResponse>> CreateUnderLockAsync(
    DocContext context,
    Guid projectId,
    CreateDocPageRequest request,
    DocPageKind kind,
    DocTemplate? template,
    DocPageAccess? access,
    Guid userId,
    CancellationToken cancellationToken)
  {
    if ((context.ParentRefusal(request.ParentId) ?? DocRules.ParentProblem(context.Tree, request.ParentId, 1)) is { } problem)
    {
      return problem;
    }

    var definition = template is { } chosen ? DocTemplateCatalog.Get(chosen) : null;
    var content = kind == DocPageKind.Folder
      ? null
      : (definition?.Document ?? DocTemplateCatalog.Blank()).ToJsonString();
    var (position, shifts) = context.Tree.MakeRoom(
      request.ParentId,
      context.PositionAmongAll(request.ParentId, null, request.Position));
    var insert = new DocPageInsert(
      Guid.NewGuid(),
      request.ParentId,
      kind,
      request.Title?.Trim() ?? definition?.Name ?? string.Empty,
      TextNormalizer.TrimToNull(request.Icon) ?? definition?.Icon,
      null,
      DocPageWidth.Readable,
      access ?? DocPageAccess.ProjectEdit,
      position,
      content);

    await pages.InsertAsync(projectId, [insert], shifts, userId, clock.GetUtcNow(), cancellationToken);

    var page = await pages.FindAsync(projectId, insert.Id, cancellationToken);

    return page is null
      ? Error.NotFound()
      : Result.Success(DocResponseMapper.ToResponse(page, DocPermission.Manage, content));
  }

  /// <summary>Notes which of the page's files it still shows, so the others are removed in time.</summary>
  private async Task TrackFilesAsync(Guid pageId, string? content, string? cover, CancellationToken cancellationToken)
  {
    var all = await files.ListAsync([pageId], cancellationToken);

    if (all.Count > 0)
    {
      await files.TrackUseAsync(
        pageId,
        [.. all.Select(file => file.Id).Where(id => DocFileCopies.IsShown(id, content, cover))],
        clock.GetUtcNow(),
        cancellationToken);
    }
  }

  private async Task<bool> IsCoverOfAsync(Guid projectId, Guid pageId, string cover, CancellationToken cancellationToken)
  {
    if (DocCover.GradientOf(cover) is not null)
    {
      return true;
    }

    return DocCover.FileOf(cover) is { } fileId
      && await files.FindAsync(projectId, pageId, fileId, cancellationToken) is { IsImage: true };
  }

  private static Error? Unwritable(DocPage page) =>
    page.IsTrashed ? Error.Conflict(TrashedMessage)
    : page.Kind == DocPageKind.Folder ? Error.Conflict("Folders have no document.")
    : null;

  private static IEnumerable<DocPage> InTreeOrder(DocContext context, Guid? parentId) =>
    context.Tree.LiveChildren(parentId)
      .Where(page => context.Permissions.CanView(page.Id))
      .SelectMany(page => InTreeOrder(context, page.Id).Prepend(page));

  /// <summary>Loads the context and requires a permission on one page.</summary>
  private async Task<Result<(DocPage Page, DocPermission Permission)>> RequireAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    DocPermission needed,
    bool forWriting,
    CancellationToken cancellationToken)
  {
    var context = await contexts.LoadAsync(workspaceId, projectId, userId, forWriting, cancellationToken);

    if (!context.IsSuccess)
    {
      return context.Error;
    }

    var page = context.Value.Require(pageId, needed);

    return page.IsSuccess
      ? Result.Success((page.Value, context.Value.Permissions.Of(pageId)!.Value))
      : page.Error;
  }
}
