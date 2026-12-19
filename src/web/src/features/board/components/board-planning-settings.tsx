import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { usePlanningSettings } from "@/features/board/hooks/use-planning-settings"
import {
  type CardSize,
  focusSlotOptions,
} from "@/features/board/model/card-size"

type BoardPlanningSettingsProps = {
  accessToken: string
  workspaceId: string
  projectId: string
  boardId: string
}

export function BoardPlanningSettings(props: BoardPlanningSettingsProps) {
  const { preferences, isLoading, isSaving, isSaved, error, change, save } =
    usePlanningSettings(props)

  if (isLoading) {
    return <p className="text-body text-muted">Loading…</p>
  }

  return (
    <form
      className="grid gap-3"
      aria-label="Planning preferences"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="planning-focus-slot">Focus slot</Label>
          <NativeSelect
            id="planning-focus-slot"
            value={preferences.maxSize ?? ""}
            onChange={(event) =>
              change({
                maxSize: (event.target.value || null) as CardSize | null,
              })
            }
          >
            {focusSlotOptions.map((option) => (
              <option key={option.label} value={option.value ?? ""}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="planning-context">Context label</Label>
          <Input
            id="planning-context"
            value={preferences.context ?? ""}
            placeholder="frontend"
            onChange={(event) =>
              change({ context: event.target.value || null })
            }
          />
        </div>
      </div>
      <label className="flex items-center justify-between gap-4 text-body">
        Rank the cards assigned to me first
        <Switch
          checked={preferences.preferAssigned}
          onCheckedChange={(preferAssigned) => change({ preferAssigned })}
        />
      </label>
      <label className="flex items-center justify-between gap-4 text-body">
        Include unassigned cards
        <Switch
          checked={preferences.includeUnassigned}
          onCheckedChange={(includeUnassigned) => change({ includeUnassigned })}
        />
      </label>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" loading={isSaving}>
          Save preferences
        </Button>
        {isSaved ? (
          <span className="text-caption text-muted" role="status">
            Saved. The board starts with them.
          </span>
        ) : null}
      </div>
    </form>
  )
}
