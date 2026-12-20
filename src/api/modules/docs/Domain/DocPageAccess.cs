namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>What everyone in the project may do with a page, besides the people invited to it.</summary>
internal enum DocPageAccess
{
  ProjectEdit,
  ProjectView,
  InvitedOnly
}
