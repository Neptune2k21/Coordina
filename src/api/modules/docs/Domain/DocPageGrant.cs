namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>A person invited to a page, with <see cref="DocPermission.View"/> or <see cref="DocPermission.Edit"/>.</summary>
internal sealed record DocPageGrant(Guid UserId, DocPermission Permission);
