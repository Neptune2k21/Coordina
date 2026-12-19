import { Plus } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Panel } from "@/components/ui/panel"
import { Tabs } from "@/components/ui/tabs"
import { Tooltip } from "@/components/ui/tooltip"
import { ProjectActionDialog } from "@/features/projects/components/project-action-dialog"
import { ProjectCard } from "@/features/projects/components/project-card"
import { ProjectCreateSheet } from "@/features/projects/components/project-create-sheet"
import { ProjectEditDialog } from "@/features/projects/components/project-edit-dialog"
import { ProjectsSkeleton } from "@/features/projects/components/projects-skeleton"
import { useProjects } from "@/features/projects/use-projects"
import { useShortcut } from "@/lib/shortcuts"
import type { Project } from "@/types/project"

type StatusView = "active" | "archived" | "completed"

const statusOf: Record<StatusView, Project["status"]> = {
  active: "ACTIVE",
  archived: "ARCHIVED",
  completed: "COMPLETED",
}

export function ProjectsPage({
  onOpenProject,
}: {
  onOpenProject?: (projectId: string) => void
}) {
  const {
    activeWorkspace,
    activeWorkspaceId,
    confirmAction,
    editingProject,
    error,
    handleConfirmAction,
    handleLifecycle,
    handleCreate,
    handleEdit,
    isCreating,
    isLoading,
    isSaving,
    isWorkspaceOwner,
    mutatingProjectId,
    projects,
    sessionUserId,
    setConfirmAction,
    setEditingProject,
    setIncludeArchived,
    setIncludeCompleted,
  } = useProjects()
  const [view, setView] = useState<StatusView>("active")
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const visible = projects.filter(
    (project) => project.status === statusOf[view]
  )

  useShortcut("c", () => setIsCreateOpen(true), {
    enabled: Boolean(activeWorkspaceId),
  })

  function show(next: StatusView) {
    setView(next)
    setIncludeArchived(next === "archived")
    setIncludeCompleted(next === "completed")
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-title-1">Projects</h1>
          <p className="text-body text-ink-2">
            Everything {activeWorkspace?.name} is working on.
          </p>
        </div>
        <Tooltip label="New project" shortcut="C">
          <Button
            variant="primary"
            disabled={!activeWorkspaceId}
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus />
            New project
          </Button>
        </Tooltip>
      </header>

      <Tabs
        aria-label="Project status"
        value={view}
        onValueChange={show}
        tabs={[
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
          { value: "completed", label: "Completed" },
        ]}
      />

      {error ? (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <ProjectsSkeleton />
      ) : visible.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => (
            <ProjectCard
              key={project.id}
              isMutating={mutatingProjectId === project.id}
              isWorkspaceOwner={isWorkspaceOwner}
              project={project}
              sessionUserId={sessionUserId}
              onArchive={(item) => void handleLifecycle(item, "archive")}
              onEdit={setEditingProject}
              onOpen={onOpenProject}
              onPermanentDelete={(item) =>
                setConfirmAction({ type: "delete", project: item })
              }
              onRestore={(item) => void handleLifecycle(item, "restore")}
            />
          ))}
        </div>
      ) : (
        <Panel>
          {view === "active" ? (
            <EmptyState
              title="No project yet"
              body="Give it a name and a date, and Coordina will tell you when the work will really be done."
              action={
                <Button
                  variant="primary"
                  disabled={!activeWorkspaceId}
                  onClick={() => setIsCreateOpen(true)}
                >
                  <Plus />
                  New project
                </Button>
              }
            />
          ) : (
            <EmptyState
              compact
              title={
                view === "archived"
                  ? "No archived project"
                  : "No completed project"
              }
            />
          )}
        </Panel>
      )}

      <ProjectCreateSheet
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        isCreating={isCreating}
        onCreate={handleCreate}
        onCreated={(project) => onOpenProject?.(project.id)}
      />
      <ProjectEditDialog
        isSaving={isSaving}
        open={editingProject !== null}
        project={editingProject}
        onOpenChange={(open) => {
          if (!open) {
            setEditingProject(null)
          }
        }}
        onSave={handleEdit}
      />
      <ProjectActionDialog
        action={confirmAction}
        isBusy={mutatingProjectId !== null}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => void handleConfirmAction()}
      />
    </div>
  )
}
