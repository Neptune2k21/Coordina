import { CaretDown, Plus, X } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Picker } from "@/components/ui/picker"
import { boardTaskStatuses } from "@/features/board/model/board-constants"
import type { BoardTaskStatus } from "@/types/task"

type BoardAddListFormProps = {
  isSaving: boolean
  onCancel: () => void
  onSubmit: (title: string, taskStatus: BoardTaskStatus) => void
}

// Keeps what is being typed here, so typing does not re-render the whole board.
export function BoardAddListForm({
  isSaving,
  onCancel,
  onSubmit,
}: BoardAddListFormProps) {
  const [title, setTitle] = useState("")
  const [taskStatus, setTaskStatus] = useState<BoardTaskStatus>("TODO")
  const statusLabel = boardTaskStatuses.find(
    (status) => status.value === taskStatus
  )?.label

  return (
    <div className="grid w-[280px] shrink-0 gap-2 self-start rounded-lg bg-tray p-2.5">
      <div className="flex gap-2">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
          aria-label="List name"
          placeholder="List name"
          className="h-9"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              onSubmit(title, taskStatus)
            }
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Cancel"
          onClick={onCancel}
        >
          <X />
        </Button>
        <Button
          type="button"
          variant="primary"
          size="icon"
          aria-label="Add list"
          disabled={!title.trim() || isSaving}
          onClick={() => onSubmit(title, taskStatus)}
        >
          <Plus />
        </Button>
      </div>
      <div className="flex items-center justify-between gap-2 text-caption text-muted">
        Cards here are
        <Picker
          label="Cards here are"
          value={taskStatus}
          options={boardTaskStatuses}
          onPick={setTaskStatus}
        >
          <button
            type="button"
            aria-label={`Cards here are: ${statusLabel}`}
            className="inline-flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 text-label text-ink transition-[background-color,scale] duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-(--focus-ring) active:scale-[0.96]"
          >
            <span key={taskStatus} className="animate-rise">
              {statusLabel}
            </span>
            <CaretDown aria-hidden className="size-3 text-muted" />
          </button>
        </Picker>
      </div>
    </div>
  )
}
