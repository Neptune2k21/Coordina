import { Plus } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"

type WorkspaceCreateDialogProps = {
  onOpenChange?: (open: boolean) => void
  open?: boolean
  trigger?: "button" | "none"
}

export function WorkspaceCreateDialog({
  onOpenChange,
  open,
  trigger = "button",
}: WorkspaceCreateDialogProps) {
  const { create, isMutating } = useWorkspaces()
  const [internalOpen, setInternalOpen] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const isOpen = open ?? internalOpen

  function setOpen(nextOpen: boolean) {
    setInternalOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      await create(name)
      setName("")
      setOpen(false)
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.errors?.name?.[0] ?? submitError.message)
        return
      }

      setError("Workspace could not be created.")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger === "button" ? (
        <DialogTrigger asChild>
          <Button type="button" variant="primary">
            <Plus weight="bold" />
            New workspace
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>
            One per team or client. Projects, people and settings stay inside
            it.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="workspace-name">Workspace name</FieldLabel>
              <Input
                id="workspace-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Product Team"
                autoComplete="organization"
              />
            </Field>
            {error ? <FieldError>{error}</FieldError> : null}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" variant="primary" loading={isMutating}>
              Create workspace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
