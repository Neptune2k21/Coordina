using Coordina.Api.Core.Results;
using Coordina.Api.Core.Scanning;
using Coordina.Api.Core.Storage;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed partial class DocFileService(
  IDocFileStore files,
  IDocPageStore pages,
  IFileStorage storage,
  IFileScanner scanner,
  FileStorageOptions storageOptions,
  DocContextLoader contexts,
  TimeProvider clock,
  ILogger<DocFileService> logger) : IDocFileService
{
  public async Task<Result<DocFileResponse>> UploadAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    DocUpload upload,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(upload);

    var name = DocFileRules.CleanName(upload.Name);
    var errors = DocFileRules.Validate(name, upload.ContentType, upload.Length, storageOptions.MaxFileBytes);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var prepared = await DocFileRules.PrepareAsync(upload, cancellationToken);

    if (!prepared.IsSuccess)
    {
      return prepared.Error;
    }

    var content = prepared.Value;
    var id = Guid.NewGuid();
    var file = new DocFile(
      id,
      projectId,
      pageId,
      name,
      content.ContentType,
      content.Length,
      $"docs/{projectId:N}/{id:N}",
      userId,
      clock.GetUtcNow());

    return await StoreAsync(workspaceId, file, content.Content, cancellationToken);
  }

  public async Task<Result<DocFileDownload>> OpenAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid fileId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var context = await contexts.LoadAsync(workspaceId, projectId, userId, false, cancellationToken);

    if (!context.IsSuccess)
    {
      return context.Error;
    }

    var page = context.Value.Require(pageId, DocPermission.View);

    if (!page.IsSuccess)
    {
      return page.Error;
    }

    var file = await files.FindAsync(projectId, pageId, fileId, cancellationToken);

    if (file is not null && Unopenable(file) is { } refusal)
    {
      return refusal;
    }

    var content = file is null ? null : await storage.OpenAsync(file.StorageKey, cancellationToken);

    return file is null || content is null
      ? Error.NotFound()
      : Result.Success(new DocFileDownload(content, DocFileRules.ServedType(file), file.Name, file.IsImage));
  }

  private DocFileResponse ToResponse(DocFile file) =>
    new(file.Id, file.PageId, file.Name, file.ContentType, file.Size, file.IsImage, Unopenable(file) is null, file.CreatedAt);

  private Error? Unopenable(DocFile file) => file.ScanStatus switch
  {
    DocFileScanStatus.Infected => Error.Conflict("A virus was found in this file, so it was removed."),
    DocFileScanStatus.Pending when scanner.IsEnabled =>
      Error.Conflict("This file is still being checked for viruses. Try again in a few minutes."),
    _ => null
  };

  [LoggerMessage(LogLevel.Warning, "User {UserId} sent an infected file to project {ProjectId}: {Threat}.")]
  private static partial void LogInfected(ILogger logger, Guid userId, Guid projectId, string? threat);

  /// <summary>Records, scans and stores a checked file, then puts it on its page.</summary>
  private async Task<Result<DocFileResponse>> StoreAsync(
    Guid workspaceId,
    DocFile file,
    Stream content,
    CancellationToken cancellationToken)
  {
    // Recorded first and put on its page last: whatever stops the upload in
    // between leaves a file on no page, which DocFileSweeper removes.
    var reserved = await RunOnEditablePageAsync(workspaceId, file, async token =>
    {
      if (await StorageRefusalAsync(file, token) is { } refusal)
      {
        return refusal;
      }

      await files.ReserveAsync(file, token);
      return Result.Success(true);
    }, cancellationToken);

    if (!reserved.IsSuccess)
    {
      return reserved.Error;
    }

    // Before the bytes are stored, so an infected file never is.
    var scan = await scanner.ScanAsync(content, cancellationToken);

    if (scan.Verdict == FileScanVerdict.Infected)
    {
      await files.DeleteAsync(file.Id, cancellationToken);
      LogInfected(logger, file.UploadedById, file.ProjectId, scan.Threat);
      return Error.Validation("File", "This file was not added: a virus was found in it.");
    }

    content.Position = 0;
    await storage.SaveAsync(file.StorageKey, content, file.ContentType, cancellationToken);

    var scanned = scan.Verdict == FileScanVerdict.Clean
      ? file with { ScanStatus = DocFileScanStatus.Clean, ScannedAt = clock.GetUtcNow() }
      : file;

    // The page may have been deleted, or closed to the user, meanwhile.
    var attached = await RunOnEditablePageAsync(workspaceId, file, async token =>
    {
      await files.AttachAsync(scanned, clock.GetUtcNow(), token);
      return Result.Success(true);
    }, cancellationToken);

    return attached.IsSuccess ? Result.Success(ToResponse(scanned)) : attached.Error;
  }

  /// <summary>Runs a change on the file's page under the project's lock, when its uploader may edit it.</summary>
  private Task<Result<bool>> RunOnEditablePageAsync(
    Guid workspaceId,
    DocFile file,
    Func<CancellationToken, Task<Result<bool>>> change,
    CancellationToken cancellationToken) =>
    pages.RunExclusiveAsync<Result<bool>>(
      file.ProjectId,
      async token =>
      {
        var context = await contexts.LoadAsync(workspaceId, file.ProjectId, file.UploadedById, true, token);

        if (!context.IsSuccess)
        {
          return context.Error;
        }

        var page = context.Value.Require(file.PageId, DocPermission.Edit);

        return !page.IsSuccess ? page.Error
          : page.Value.IsTrashed ? Error.Conflict(DocPageService.TrashedMessage)
          : await change(token);
      },
      cancellationToken);

  private async Task<Error?> StorageRefusalAsync(DocFile file, CancellationToken cancellationToken)
  {
    var usage = await files.GetUsageAsync(
      file.ProjectId,
      file.UploadedById,
      clock.GetUtcNow() - DocFileRules.DetachedLifetime,
      cancellationToken);

    return usage.ProjectBytes + file.Size > storageOptions.MaxProjectBytes
      ? Error.Conflict($"This project's files are at their limit of {DocFileRules.FormatSize(storageOptions.MaxProjectBytes)}.")
      : usage.UserBytes + file.Size > storageOptions.MaxUserBytes
        ? Error.Conflict($"The files you added are at your limit of {DocFileRules.FormatSize(storageOptions.MaxUserBytes)}.")
        : null;
  }
}
