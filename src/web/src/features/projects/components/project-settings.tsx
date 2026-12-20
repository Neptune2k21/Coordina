import {
  Archive,
  ArrowCounterClockwise,
  CheckCircle,
  Trash,
} from "@phosphor-icons/react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { BoardSettings } from "@/features/board"
import { ProjectActionDialog } from "@/features/projects/components/project-action-dialog"
import { ProjectDetailsFields } from "@/features/projects/components/project-details-fields"
import { useProjectSettings } from "@/features/projects/use-project-settings"
import type { Project } from "@/types/project"

type ProjectSettingsProps = {
  project: Project
  onProjectChange: (project: Project) => void
  onDeleted: () => void
}

const statusDescriptions: Record<Project["status"], string> = {
  ACTIVE: "Active: the team plans and delivers work here.",
  ARCHIVED:
    "Archived: hidden from the project list by default, and still editable.",
  COMPLETED: "Completed: read-only for good.",
}

export function ProjectSettings({
  onDeleted,
  onProjectChange,
  project,
}: ProjectSettingsProps) {
  const settings = useProjectSettings({ project, onProjectChange, onDeleted })

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <SettingsSection
        title="General"
        description="How the project shows up in the workspace."
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void settings.saveDetails()
          }}
        >
          <fieldset disabled={!settings.canManage} className="contents">
            <FieldGroup>
              <ProjectDetailsFields
                idPrefix="settings-project"
                value={settings.details}
                onChange={settings.changeDetails}
              />
            </FieldGroup>
          </fieldset>
          {settings.canManage ? (
            <div className="flex items-center gap-3">
              <Button
                type="submit"
                variant="primary"
                loading={settings.isSaving}
              >
                Save details
              </Button>
              {settings.isSaved ? (
                <span role="status" className="text-caption text-muted">
                  Saved.
                </span>
              ) : null}
            </div>
          ) : null}
          {settings.detailsError ? (
            <p role="alert" className="text-caption text-danger">
              {settings.detailsError}
            </p>
          ) : null}
          {settings.canManage ? null : (
            <p className="text-body text-muted">
              {project.status === "COMPLETED"
                ? "Completed projects are read-only."
                : "Only workspace owners and the project owner can change these settings."}
            </p>
          )}
        </form>
      </SettingsSection>

      <SettingsSection
        title="Lifecycle"
        description={statusDescriptions[project.status]}
      >
        {settings.canManage && project.status !== "COMPLETED" ? (
          <div className="flex flex-wrap gap-2">
            {project.status === "ACTIVE" ? (
              <>
                <Button
                  type="button"
                  onClick={() => settings.askToConfirm("complete")}
                >
                  <CheckCircle />
                  Complete project
                </Button>
                <Button
                  type="button"
                  onClick={() => settings.askToConfirm("archive")}
                >
                  <Archive />
                  Archive project
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => settings.askToConfirm("restore")}
              >
                <ArrowCounterClockwise />
                Restore project
              </Button>
            )}
          </div>
        ) : null}
        {settings.actionError ? (
          <p role="alert" className="text-caption text-danger">
            {settings.actionError}
          </p>
        ) : null}
      </SettingsSection>

      <BoardSettings project={project} workspaceId={settings.workspaceId} />

      {settings.canPermanentlyDelete ? (
        <SettingsSection
          title="Delete project"
          description="Deletes the project with its board, cards and history, for everyone. This cannot be undone."
          tone="danger"
        >
          <Button
            type="button"
            variant="danger"
            className="w-fit"
            onClick={() => settings.askToConfirm("delete")}
          >
            <Trash />
            Delete permanently
          </Button>
        </SettingsSection>
      ) : null}

      <ProjectActionDialog
        action={settings.confirmAction}
        isBusy={settings.isRunningAction}
        onCancel={settings.cancelAction}
        onConfirm={() => void settings.runConfirmedAction()}
      />
    </div>
  )
}
