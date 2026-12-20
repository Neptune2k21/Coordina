import { Plus, X } from "@phosphor-icons/react"

import { IconButton } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { userLabel } from "@/features/board/model/board-format"
import { cn } from "@/lib/utils"
import type { BoardCard, BoardCardSubtask } from "@/types/task"

type CardSubtasksSectionProps = {
  addSubtask: () => Promise<void>
  card: BoardCard
  isReadOnly: boolean
  isSaving: boolean
  onDeleteSubtask: (card: BoardCard, subtask: BoardCardSubtask) => Promise<void>
  onUpdateSubtask: (
    card: BoardCard,
    subtask: BoardCardSubtask,
    input: { title?: string; isCompleted?: boolean }
  ) => Promise<void>
  setSubtaskInput: (value: string) => void
  subtaskInput: string
}

export function CardSubtasksSection({
  addSubtask,
  card,
  isReadOnly,
  isSaving,
  onDeleteSubtask,
  onUpdateSubtask,
  setSubtaskInput,
  subtaskInput,
}: CardSubtasksSectionProps) {
  const done = card.subtasks.filter((item) => item.isCompleted).length
  const total = card.subtasks.length

  return (
    <section className="grid gap-2" aria-labelledby="card-subtasks">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="card-subtasks" className="text-label text-ink-2">
          Subtasks
        </h3>
        {total > 0 ? (
          <span className="font-mono text-data-sm text-muted">
            {done}/{total}
          </span>
        ) : null}
      </div>
      {total > 0 ? (
        <Progress value={done} max={total} className="mb-1" />
      ) : null}
      {total > 0 ? (
        <ul className="grid">
          {card.subtasks.map((subtask) => (
            <li
              key={subtask.id}
              className="group/subtask flex min-h-10 items-center gap-2 rounded-sm px-1 hover:bg-surface-2/70"
            >
              <Checkbox
                aria-label={`Done: ${subtask.title}`}
                checked={subtask.isCompleted}
                disabled={isReadOnly || isSaving}
                onCheckedChange={(isCompleted) =>
                  void onUpdateSubtask(card, subtask, { isCompleted })
                }
              />
              <input
                aria-label="Subtask title"
                defaultValue={subtask.title}
                disabled={isReadOnly || isSaving}
                className={cn(
                  "h-8 min-w-0 flex-1 rounded-sm bg-transparent px-1.5 text-body outline-none focus-visible:bg-surface focus-visible:shadow-(--focus-ring)",
                  subtask.isCompleted && "text-muted line-through"
                )}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.currentTarget.blur()
                  }
                }}
                onBlur={(event) => {
                  const next = event.currentTarget.value.trim()
                  if (next && next !== subtask.title) {
                    void onUpdateSubtask(card, subtask, { title: next })
                  }
                }}
              />
              {subtask.completedBy ? (
                <span className="hidden text-caption text-muted md:inline">
                  {userLabel(subtask.completedBy)}
                </span>
              ) : null}
              {!isReadOnly ? (
                <IconButton
                  label={`Delete ${subtask.title}`}
                  size="sm"
                  icon={<X />}
                  disabled={isSaving}
                  className="opacity-0 group-hover/subtask:opacity-100 focus-visible:opacity-100"
                  onClick={() => void onDeleteSubtask(card, subtask)}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {!isReadOnly ? (
        <label className="flex min-h-10 items-center gap-2 rounded-sm px-1.5 text-muted focus-within:bg-surface focus-within:shadow-(--focus-ring) hover:bg-surface-2/70">
          <Plus className="size-4 shrink-0" />
          <input
            aria-label="Add a subtask"
            value={subtaskInput}
            placeholder="Add a subtask"
            disabled={isSaving}
            onChange={(event) => setSubtaskInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && subtaskInput.trim()) {
                void addSubtask()
              }
            }}
            className="h-8 min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted"
          />
        </label>
      ) : null}
    </section>
  )
}
