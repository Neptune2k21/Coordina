import { CircleNotch } from "@phosphor-icons/react"
import { useState } from "react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import type { Workspace } from "@/types/workspace"

const nameMinLength = 2
const nameMaxLength = 80

/** Keyed by workspace in the page, so switching workspace starts it afresh. */
export function WorkspaceRenameSection({
  workspace,
}: {
  workspace: Workspace
}) {
  const { isMutating, rename } = useWorkspaces()
  const [name, setName] = useState(workspace.name)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const trimmed = name.trim()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaved(false)

    const invalid = validate(trimmed)

    if (invalid) {
      setError(invalid)
      return
    }

    setError(null)

    try {
      const renamed = await rename(workspace.id, trimmed)
      setName(renamed.name)
      setSaved(true)
    } catch (renameError) {
      setError(
        renameError instanceof ApiError
          ? (renameError.errors?.name?.[0] ?? renameError.message)
          : "The workspace could not be renamed."
      )
    }
  }

  return (
    <SettingsSection
      title="Name"
      description="Every member sees this name in the workspace switcher."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="workspace-rename">Workspace name</FieldLabel>
          <Input
            id="workspace-rename"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setSaved(false)
            }}
            aria-invalid={Boolean(error)}
            autoComplete="organization"
            className="h-11 rounded-md bg-white px-3 text-sm dark:bg-zinc-950/60"
          />
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={isMutating || trimmed === workspace.name}
          >
            {isMutating ? (
              <CircleNotch className="size-4 animate-spin" />
            ) : null}
            Save name
          </Button>
          {saved ? (
            <p role="status" className="text-sm text-muted-foreground">
              Workspace renamed.
            </p>
          ) : null}
        </div>
      </form>
    </SettingsSection>
  )
}

function validate(name: string) {
  if (name.length === 0) {
    return "Workspace name is required."
  }

  if (name.length < nameMinLength) {
    return `Workspace name must be at least ${nameMinLength} characters.`
  }

  return name.length > nameMaxLength
    ? `Workspace name must be ${nameMaxLength} characters or fewer.`
    : null
}
