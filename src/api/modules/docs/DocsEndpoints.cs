using Coordina.Api.Core.Http;
using Coordina.Api.Core.Results;
using Coordina.Api.Core.Security;
using Coordina.Api.Core.Storage;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs;

internal static class DocsEndpoints
{
  public static IEndpointRouteBuilder MapDocsEndpoints(this IEndpointRouteBuilder app)
  {
    app.MapApiGroup("/doc-templates", "Docs")
      .MapGet("/", (IDocPageService docs) => Results.Ok(docs.ListTemplates()))
      .Produces<IReadOnlyList<DocTemplateResponse>>(StatusCodes.Status200OK)
      .WithSummary("List page templates")
      .WithDescription("Templates a new page can start from. Their content is filled in when a page is created from one.");

    var docs = app.MapApiGroup("/workspaces/{workspaceId:guid}/projects/{projectId:guid}/docs", "Docs");
    var page = docs.MapGroup("/{pageId:guid}");

    MapTree(docs);
    MapPage(page);
    MapPersonal(page);
    MapFiles(page);

    return app;
  }

  private static void MapTree(RouteGroupBuilder docs)
  {
    docs.MapGet("/", GetTree)
      .Produces<DocTreeResponse>(StatusCodes.Status200OK)
      .WithSummary("Get the documents tree")
      .WithDescription("The project's live pages and folders in tree order (each after its parent, siblings by position), with the user's favourites and recently opened pages.");

    docs.MapPost("/", Create)
      .Produces<DocPageResponse>(StatusCodes.Status201Created)
      .WithSummary("Create a page or folder")
      .WithDescription("Creates a page (optionally from a template) or a folder, under a parent or at the top level.");

    docs.MapGet("/trash", ListTrash)
      .Produces<IReadOnlyList<DocPageSummaryResponse>>(StatusCodes.Status200OK)
      .WithSummary("List the trash")
      .WithDescription("Pages and folders put in the trash, latest first. Their subpages went with them and come back with them.");

    docs.MapGet("/search", Search)
      .Produces<IReadOnlyList<DocSearchHitResponse>>(StatusCodes.Status200OK)
      .WithSummary("Search the pages' text")
      .WithDescription("The pages the user can read whose title or text holds every word of `query`, the best match first, with the passage that matches. Capitals and accents do not matter; a word also finds its other forms in French and English, and the longer words it starts. At most 20.");

    docs.MapGet("/backlinks", ListBacklinks)
      .Produces<IReadOnlyList<DocBacklinkResponse>>(StatusCodes.Status200OK)
      .WithSummary("List the pages that mention something")
      .WithDescription("The pages the user can read that mention a card (milestones included), a page or a person, latest change first, with the sentences around the mentions and the decisions that name it. `kind` is CARD, PAGE or PERSON.");
  }

  private static void MapPage(RouteGroupBuilder page)
  {
    page.MapGet("/", Get)
      .Produces<DocPageResponse>(StatusCodes.Status200OK)
      .WithSummary("Get a page")
      .WithDescription("A page with its document and the revision to send back when saving. Changes nothing.");

    page.MapPatch("/", Update)
      .Produces<DocPageSummaryResponse>(StatusCodes.Status200OK)
      .WithSummary("Rename or restyle a page")
      .WithDescription("Changes a page's title, icon or width.");

    page.MapPut("/content", SaveContent)
      .Produces<DocContentSavedResponse>(StatusCodes.Status200OK)
      .WithSummary("Save a page's document")
      .WithDescription("Replaces the document. Fails with 409 when the page was saved since BaseRevision, so no one's work is overwritten silently.");

    page.MapPost("/move", Move)
      .Produces<DocPageSummaryResponse>(StatusCodes.Status200OK)
      .WithSummary("Move a page")
      .WithDescription("Puts a page under another parent or at another position; its subpages move with it.");

    page.MapPost("/duplicate", Duplicate)
      .Produces<DocPageSummaryResponse>(StatusCodes.Status201Created)
      .WithSummary("Duplicate a page")
      .WithDescription("Copies a page and its subpages right after it.");

    page.MapDelete("/", Trash)
      .Produces(StatusCodes.Status204NoContent)
      .WithSummary("Move a page to the trash")
      .WithDescription("Moves a page and its subpages to the trash, from where they can be restored.");

    page.MapPost("/restore", Restore)
      .Produces<DocPageSummaryResponse>(StatusCodes.Status200OK)
      .WithSummary("Restore a page from the trash")
      .WithDescription("Brings back a page and what went to the trash with it, last under its parent, or at the top level if the parent is gone.");

    page.MapDelete("/permanent", Delete)
      .Produces(StatusCodes.Status204NoContent)
      .WithSummary("Delete a page for good")
      .WithDescription("Deletes a page in the trash and what went with it. Only its author or the project's owners can.");
  }

  private static void MapFiles(RouteGroupBuilder page)
  {
    // DocFileRules says why a file just over the limit is refused.
    var maxFileBytes = ((IEndpointRouteBuilder)page).ServiceProvider.GetRequiredService<FileStorageOptions>().MaxFileBytes;

    page.MapPost("/files", Upload)
      .AcceptsUpload(maxFileBytes)
      .Produces<DocFileResponse>(StatusCodes.Status201Created)
      .WithSummary("Add an image or a file to a page")
      .WithDescription("Uploads a file (the form field `file`) to a page the user can edit. Images (PNG, JPEG, GIF, WebP, AVIF) show inline; other files download. 25 MB at most unless configured. What a file is comes from its content, not from the type sent with it; images lose their metadata, such as where a photo was taken. Programs and infected files are refused. Answers 409 when the project or the user has no storage left.");

    page.MapGet("/files/{fileId:guid}", Download)
      .Produces(StatusCodes.Status200OK)
      .WithSummary("Get a page's image or file")
      .WithDescription("Sends the file to someone who can read the page. Never served through a public link. Answers 409 while the file waits for the antivirus, and once a virus was found in it.");
  }

  private static void MapPersonal(RouteGroupBuilder page)
  {
    page.MapGet("/sharing", GetSharing)
      .Produces<DocSharingResponse>(StatusCodes.Status200OK)
      .WithSummary("Get who has access to a page")
      .WithDescription("The page's general access and the people invited to it. Its author and the owners of the workspace and project always have full access.");

    page.MapPut("/sharing", UpdateSharing)
      .Produces<DocSharingResponse>(StatusCodes.Status200OK)
      .WithSummary("Change who has access to a page")
      .WithDescription("Sets the general access and replaces the invited people. A subpage is never more open than the pages above it. Only the page's author and the owners can.");

    page.MapPut("/favourite", (Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocPageService service, CancellationToken token) =>
        Favourite(workspaceId, projectId, pageId, true, user, service, token))
      .Produces(StatusCodes.Status204NoContent)
      .WithSummary("Add a page to favourites")
      .WithDescription("Adds the page to the user's favourites in this project.");

    page.MapDelete("/favourite", (Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocPageService service, CancellationToken token) =>
        Favourite(workspaceId, projectId, pageId, false, user, service, token))
      .Produces(StatusCodes.Status204NoContent)
      .WithSummary("Remove a page from favourites")
      .WithDescription("Removes the page from the user's favourites.");

    page.MapPost("/visit", Visit)
      .Produces(StatusCodes.Status204NoContent)
      .WithSummary("Record a visit")
      .WithDescription("Notes that the user opened the page, for their recent pages.");
  }

  private static async Task<IResult> GetTree(Guid workspaceId, Guid projectId, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.GetTreeAsync(workspaceId, projectId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Create(Guid workspaceId, Guid projectId, CreateDocPageRequest request, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.CreateAsync(workspaceId, projectId, request, user.Id, cancellationToken))
      .ToCreatedResult(page => $"/workspaces/{workspaceId}/projects/{projectId}/docs/{page.Page.Id}");

  private static async Task<IResult> ListTrash(Guid workspaceId, Guid projectId, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.ListTrashAsync(workspaceId, projectId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Search(Guid workspaceId, Guid projectId, string? query, CurrentUser user, IDocSearchService search, CancellationToken cancellationToken) =>
    (await search.FindAsync(workspaceId, projectId, query, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> ListBacklinks(Guid workspaceId, Guid projectId, string? kind, Guid? targetId, CurrentUser user, IDocBacklinkService backlinks, CancellationToken cancellationToken) =>
    (await backlinks.ListAsync(workspaceId, projectId, kind, targetId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Get(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.GetAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Update(Guid workspaceId, Guid projectId, Guid pageId, UpdateDocPageRequest request, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.UpdateAsync(workspaceId, projectId, pageId, request, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> SaveContent(Guid workspaceId, Guid projectId, Guid pageId, SaveDocContentRequest request, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.SaveContentAsync(workspaceId, projectId, pageId, request, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Move(Guid workspaceId, Guid projectId, Guid pageId, MoveDocPageRequest request, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.MoveAsync(workspaceId, projectId, pageId, request, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Duplicate(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.DuplicateAsync(workspaceId, projectId, pageId, user.Id, cancellationToken))
      .ToCreatedResult(copy => $"/workspaces/{workspaceId}/projects/{projectId}/docs/{copy.Id}");

  private static async Task<IResult> Trash(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.TrashAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToNoContentResult();

  private static async Task<IResult> Restore(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.RestoreAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Delete(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocTreeService tree, CancellationToken cancellationToken) =>
    (await tree.DeleteAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToNoContentResult();

  private static async Task<IResult> Favourite(Guid workspaceId, Guid projectId, Guid pageId, bool isFavourite, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.SetFavouriteAsync(workspaceId, projectId, pageId, isFavourite, user.Id, cancellationToken)).ToNoContentResult();

  private static async Task<IResult> GetSharing(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocSharingService sharing, CancellationToken cancellationToken) =>
    (await sharing.GetAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> UpdateSharing(Guid workspaceId, Guid projectId, Guid pageId, UpdateDocSharingRequest request, CurrentUser user, IDocSharingService sharing, CancellationToken cancellationToken) =>
    (await sharing.UpdateAsync(workspaceId, projectId, pageId, request, user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> Upload(Guid workspaceId, Guid projectId, Guid pageId, IFormFile? file, CurrentUser user, IDocFileService files, CancellationToken cancellationToken)
  {
    if (file is null)
    {
      return Error.Validation("File", "Send the file in the form field `file`.").ToHttpResult();
    }

    await using var content = file.OpenReadStream();
    var result = await files.UploadAsync(
      workspaceId,
      projectId,
      pageId,
      new DocUpload(file.FileName, file.ContentType, file.Length, content),
      user.Id,
      cancellationToken);

    return result.ToCreatedResult(saved => $"/workspaces/{workspaceId}/projects/{projectId}/docs/{pageId}/files/{saved.Id}");
  }

  private static async Task<IResult> Download(Guid workspaceId, Guid projectId, Guid pageId, Guid fileId, CurrentUser user, IDocFileService files, CancellationToken cancellationToken)
  {
    var result = await files.OpenAsync(workspaceId, projectId, pageId, fileId, user.Id, cancellationToken);

    if (!result.IsSuccess)
    {
      return result.Error.ToHttpResult();
    }

    var file = result.Value;

    return new UntrustedFileHttpResult(
      file.Content,
      file.ContentType,
      file.IsInline ? null : file.Name,
      version: $"{fileId:N}");
  }

  private static async Task<IResult> Visit(Guid workspaceId, Guid projectId, Guid pageId, CurrentUser user, IDocPageService docs, CancellationToken cancellationToken) =>
    (await docs.RecordVisitAsync(workspaceId, projectId, pageId, user.Id, cancellationToken)).ToNoContentResult();
}
