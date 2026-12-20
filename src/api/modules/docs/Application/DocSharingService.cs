using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Modules.Workspaces.Application;
using Coordina.Api.Shared.Enums;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed class DocSharingService(
  IDocPageStore pages,
  IWorkspaceStore workspaces,
  DocContextLoader contexts,
  TimeProvider clock) : IDocSharingService
{
  public const int MaxPeople = 100;

  public async Task<Result<DocSharingResponse>> GetAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var context = await contexts.LoadAsync(workspaceId, projectId, userId, false, cancellationToken);

    if (!context.IsSuccess)
    {
      return context.Error;
    }

    var page = context.Value.Require(pageId, DocPermission.View);

    return page.IsSuccess
      ? Result.Success(ToResponse(page.Value.Access, await pages.ListGrantsAsync(pageId, cancellationToken)))
      : page.Error;
  }

  public async Task<Result<DocSharingResponse>> UpdateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    UpdateDocSharingRequest request,
    Guid userId,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var people = request.People ?? [];
    var errors = new ValidationErrors()
      .RequiredCode<DocPageAccess>("Access", request.Access, "Access", out var access)
      .AddIf(people.Count > MaxPeople, "People", $"A page can be shared with {MaxPeople} people at most.")
      .AddIf(people.Any(person => person.UserId is null), "People", "Every person needs a user id.")
      .AddIf(
        people.Where(person => person.UserId is not null).GroupBy(person => person.UserId).Any(group => group.Count() > 1),
        "People",
        "Each person appears once.")
      .AddIf(
        people.Any(person => !EnumCode.TryParse<DocPermission>(person.Permission, out var permission) || permission == DocPermission.Manage),
        "People",
        "Each person can VIEW or EDIT.");

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var context = await contexts.LoadAsync(workspaceId, projectId, userId, true, cancellationToken);

    if (!context.IsSuccess)
    {
      return context.Error;
    }

    var page = context.Value.Require(
      pageId,
      DocPermission.Manage,
      "Only the page's author or the project's owners can change who has access.");

    if (!page.IsSuccess)
    {
      return page.Error;
    }

    var grants = people
      .Select(person => new DocPageGrant(person.UserId!.Value, EnumCode.Parse<DocPermission>(person.Permission!)))
      .ToList();

    foreach (var grant in grants)
    {
      if (await workspaces.FindUserRoleAsync(workspaceId, grant.UserId, cancellationToken) is null)
      {
        return Error.Validation("People", "Pages can only be shared with members of the workspace.");
      }
    }

    await pages.SaveSharingAsync(pageId, access!.Value, grants, userId, clock.GetUtcNow(), cancellationToken);
    return Result.Success(ToResponse(access.Value, grants));
  }

  private static DocSharingResponse ToResponse(DocPageAccess access, IEnumerable<DocPageGrant> grants) =>
    new(
      EnumCode.Format(access),
      [.. grants.Select(grant => new DocGrantResponse(grant.UserId, EnumCode.Format(grant.Permission)))]);
}
