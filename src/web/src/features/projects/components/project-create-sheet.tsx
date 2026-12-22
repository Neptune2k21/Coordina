import { CalendarBlank, X } from "@phosphor-icons/react"
import { useId, useState } from "react"

import { Button, IconButton } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { fieldControl, Input } from "@/components/ui/input"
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
import { longDate, todayDateKey } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/project"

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
  const [targetDate, setTargetDate] = useState<string | null>(null)
  const [lists, setLists] = useState(() => presetLists("simple"))
  const [error, setError] = useState<string | null>(null)
  const titles = cleanListTitles(lists)

  function reset() {
    setName("")
    setTargetDate(null)
    setLists(presetLists("simple"))
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      const project = await onCreate({
        name: name.trim(),
        targetDate,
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
            <Label id={`${formId}-date-label`} htmlFor={`${formId}-date`}>
              When must it ship?
            </Label>
            <div className="relative flex items-center">
              <DatePicker
                value={targetDate}
                minValue={todayDateKey()}
                onPick={setTargetDate}
              >
                <button
                  id={`${formId}-date`}
                  type="button"
                  aria-labelledby={`${formId}-date-label ${formId}-date-value`}
                  aria-describedby={`${formId}-date-hint`}
                  className={cn(
                    fieldControl,
                    "flex h-[42px] cursor-pointer items-center gap-2.5 text-left aria-expanded:border-moss",
                    !targetDate && "text-muted"
                  )}
                >
                  <CalendarBlank aria-hidden className="size-4 text-muted" />
                  <span
                    key={targetDate}
                    id={`${formId}-date-value`}
                    className="animate-rise"
                  >
                    {targetDate ? longDate(targetDate) : "Pick a day"}
                  </span>
                </button>
              </DatePicker>
              {targetDate ? (
                <IconButton
                  type="button"
                  label="Clear the date"
                  size="sm"
                  icon={<X />}
                  onClick={() => setTargetDate(null)}
                  className="absolute right-1.5"
                />
              ) : null}
            </div>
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
