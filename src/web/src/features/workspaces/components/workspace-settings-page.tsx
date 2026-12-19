import { SettingsHeader } from "@/components/layout/settings-section"
import { WorkspaceDeleteSection } from "@/features/workspaces/components/workspace-delete-section"
import { WorkspaceInvitePanel } from "@/features/workspaces/components/workspace-invite-panel"
import { WorkspaceMembersPanel } from "@/features/workspaces/components/workspace-members-panel"
import { WorkspaceRenameSection } from "@/features/workspaces/components/workspace-rename-section"
import { useWorkspaces } from "@/features/workspaces/workspace-context"

type WorkspaceSettingsPageProps = {
  onWorkspaceDeleted: () => void
}

export function WorkspaceSettingsPage({
  onWorkspaceDeleted,
}: WorkspaceSettingsPageProps) {
  const { activeWorkspace } = useWorkspaces()

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <SettingsHeader
        kicker="Workspace settings"
        title={activeWorkspace?.name}
        description="Who has access, and how people join."
      />

      {activeWorkspace?.role === "OWNER" ? (
        <WorkspaceRenameSection
          key={activeWorkspace.id}
          workspace={activeWorkspace}
        />
      ) : null}

      <WorkspaceMembersPanel />
      <WorkspaceInvitePanel />

      {activeWorkspace?.role === "OWNER" ? (
        <WorkspaceDeleteSection
          key={activeWorkspace.id}
          workspace={activeWorkspace}
          onDeleted={onWorkspaceDeleted}
        />
      ) : null}
    </div>
  )
}
