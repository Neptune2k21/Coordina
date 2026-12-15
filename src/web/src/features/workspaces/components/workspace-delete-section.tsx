import { CircleNotch, Trash } from "@phosphor-icons/react"
import { useState } from "react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import type { Workspace } from "@/types/workspace"

type WorkspaceDeleteSectionProps = {
  workspace: Workspace
  onDeleted: () => void
}

/** Keyed by workspace in the page, so a typed confirmation never carries over. */
export function WorkspaceDeleteSection({
  onDeleted,
  workspace,
}: WorkspaceDeleteSectionProps) {
  const { isMutating, remove } = useWorkspaces()
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState<string | null>(null)
  const confirmed = confirmation === workspace.name

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!confirmed) {
      return
    }

    setError(null)

    try {
      await remove(workspace.id)
      onDeleted()
    } catch (deleteError) {
      setError(
        deleteError instanceof ApiError
          ? deleteError.message
          : "The workspace could not be deleted."
      )
    }
  }

  return (
    <SettingsSection
      title="Delete workspace"
      description="Deletes its projects, boards and cards for every member. This cannot be undone."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <Field>
          <FieldLabel htmlFor="workspace-delete-confirmation">
            Workspace name
          </FieldLabel>
          <Input
            id="workspace-delete-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="h-11 rounded-md bg-white px-3 text-sm dark:bg-zinc-950/60"
          />
          <FieldDescription>
            Type <strong>{workspace.name}</strong> to confirm.
          </FieldDescription>
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
        <div>
          <Button
            type="submit"
            variant="destructive"
            disabled={isMutating || !confirmed}
          >
            {isMutating ? (
              <CircleNotch className="size-4 animate-spin" />
            ) : (
              <Trash className="size-4" />
            )}
            Delete workspace
          </Button>
        </div>
      </form>
    </SettingsSection>
  )
}
