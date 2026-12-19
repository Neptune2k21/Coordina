import { Plus, X } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
      <label className="flex items-center justify-between gap-2 text-caption text-muted">
        Cards here are
        <select
          className="h-8 min-w-0 rounded-sm border border-line-control bg-surface px-2 text-label text-ink"
          value={taskStatus}
          onChange={(event) =>
            setTaskStatus(event.target.value as BoardTaskStatus)
          }
        >
          {boardTaskStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
