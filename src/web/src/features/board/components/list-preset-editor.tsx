import { Plus, X } from "@phosphor-icons/react"
import { useState } from "react"

import { IconButton } from "@/components/ui/button"
import { SegmentedControl } from "@/components/ui/segmented-control"
import {
  listPresets,
  maxStartingLists,
  presetLists,
  type ListPresetId,
} from "@/features/board/model/list-presets"

type ListPresetEditorProps = {
  lists: string[]
  onListsChange: (lists: string[]) => void
  disabled?: boolean
}

/** Starting lists as editable pills, filled by a preset the user can then rename, remove or extend. */
export function ListPresetEditor({
  lists,
  onListsChange,
  disabled = false,
}: ListPresetEditorProps) {
  const [preset, setPreset] = useState<ListPresetId | "custom">(() => {
    const match = listPresets.find(
      (item) => item.lists.join("|") === lists.join("|")
    )
    return match?.id ?? "custom"
  })

  function choosePreset(id: ListPresetId) {
    setPreset(id)
    onListsChange(presetLists(id))
  }

  function rename(index: number, title: string) {
    setPreset("custom")
    onListsChange(lists.map((item, i) => (i === index ? title : item)))
  }

  function remove(index: number) {
    setPreset("custom")
    onListsChange(lists.filter((_, i) => i !== index))
  }

  return (
    <div className="grid gap-3">
      <SegmentedControl<ListPresetId | "custom">
        aria-label="List preset"
        options={listPresets.map((item) => ({
          value: item.id,
          label: item.label,
        }))}
        value={preset}
        onValueChange={(value) => value !== "custom" && choosePreset(value)}
      />
      <ol className="flex flex-wrap gap-1.5" aria-label="Starting lists">
        {lists.map((title, index) => (
          <li
            key={index}
            className="inline-flex items-center gap-0.5 rounded-sm border border-line bg-surface-2 py-0.5 pr-0.5 pl-2.5"
          >
            <input
              aria-label={`List ${index + 1}`}
              value={title}
              disabled={disabled}
              size={Math.max(4, title.length)}
              maxLength={60}
              onChange={(event) => rename(index, event.target.value)}
              className="min-w-0 bg-transparent text-label text-ink outline-none"
            />
            <IconButton
              label={`Remove ${title || "list"}`}
              size="sm"
              icon={<X />}
              disabled={disabled || lists.length === 1}
              onClick={() => remove(index)}
            />
          </li>
        ))}
        {lists.length < maxStartingLists ? (
          <li>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setPreset("custom")
                onListsChange([...lists, ""])
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-label text-muted transition-colors duration-(--dur-state) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
            >
              <Plus className="size-4" />
              Add a list
            </button>
          </li>
        ) : null}
      </ol>
    </div>
  )
}
