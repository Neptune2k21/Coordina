import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { FieldError } from "@/components/ui/field"
import {
  ListPresetEditor,
  cleanListTitles,
  presetLists,
} from "@/features/board"
import { projectErrorMessage } from "@/features/projects/project-details"
import type { NewProject } from "@/features/projects/use-projects"
import type { Project } from "@/types/project"

function today() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

type ProjectCreateSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isCreating: boolean
  onCreate: (input: NewProject) => Promise<Project>
  onCreated: (project: Project) => void
}

/** One step from a name to an open project: its target date and its starting lists. */
export function ProjectCreateSheet({
  open,
  onOpenChange,
  isCreating,
  onCreate,
  onCreated,
}: ProjectCreateSheetProps) {
  const formId = useId()
  const [name, setName] = useState("")
  const [targetDate, setTargetDate] = useState("")
  const [lists, setLists] = useState(() => presetLists("simple"))
  const [error, setError] = useState<string | null>(null)
  const titles = cleanListTitles(lists)

  function reset() {
    setName("")
    setTargetDate("")
    setLists(presetLists("simple"))
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      const project = await onCreate({
        name: name.trim(),
        targetDate: targetDate || null,
        lists: titles,
      })
      reset()
      onOpenChange(false)
      onCreated(project)
    } catch (submitError) {
      setError(
        projectErrorMessage(submitError, "The project could not be created.")
      )
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <SheetContent
        title="New project"
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              loading={isCreating}
              disabled={!name.trim() || titles.length === 0}
            >
              Create project
            </Button>
          </>
        }
      >
        <form
          id={formId}
          className="grid gap-5"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={`${formId}-name`}>Name</Label>
            <Input
              id={`${formId}-name`}
              autoFocus
              required
              maxLength={120}
              placeholder="Website relaunch"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${formId}-date`}>When must it ship?</Label>
            <Input
              id={`${formId}-date`}
              type="date"
              min={today()}
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              aria-describedby={`${formId}-date-hint`}
            />
            <p id={`${formId}-date-hint`} className="text-caption text-muted">
              Optional. With a date, Coordina forecasts your chance of making
              it.
            </p>
          </div>
          <div className="grid gap-2">
            <span className="text-label text-ink-2">
              Start with these lists
            </span>
            <ListPresetEditor
              lists={lists}
              onListsChange={setLists}
              disabled={isCreating}
            />
          </div>
          {error ? <FieldError>{error}</FieldError> : null}
        </form>
      </SheetContent>
    </Sheet>
  )
}
