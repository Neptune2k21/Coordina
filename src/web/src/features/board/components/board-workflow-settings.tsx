import { ArrowDown, ArrowUp, Plus, Trash } from "@phosphor-icons/react"
import { useState } from "react"

import { Button, IconButton } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import type { useBoardWorkflow } from "@/features/board/hooks/use-board-workflow"
import { boardTaskStatuses } from "@/features/board/model/board-constants"
import type { BoardList, BoardTaskStatus } from "@/types/task"

type BoardWorkflow = ReturnType<typeof useBoardWorkflow>

type BoardWorkflowSettingsProps = {
  workflow: BoardWorkflow
  isReadOnly: boolean
}

export function BoardWorkflowSettings({
  workflow,
  isReadOnly,
}: BoardWorkflowSettingsProps) {
  const { lists } = workflow

  return (
    <div className="grid gap-3">
      <ol
        className="grid divide-y divide-line rounded-md border border-line"
        aria-label="Board lists"
      >
        {lists.map((list, index) => (
          <WorkflowListRow
            key={list.id}
            list={list}
            otherLists={lists.filter((other) => other.id !== list.id)}
            isFirst={index === 0}
            isLast={index === lists.length - 1}
            isDisabled={isReadOnly || workflow.isSaving}
            workflow={workflow}
          />
        ))}
      </ol>
      {isReadOnly ? null : (
        <AddListRow
          isDisabled={workflow.isSaving}
          onAdd={(title, status) => workflow.add(title, status)}
        />
      )}
    </div>
  )
}

function WorkflowListRow({
  isDisabled,
  isFirst,
  isLast,
  list,
  otherLists,
  workflow,
}: {
  isDisabled: boolean
  isFirst: boolean
  isLast: boolean
  list: BoardList
  otherLists: BoardList[]
  workflow: BoardWorkflow
}) {
  const [title, setTitle] = useState(list.title)
  const [isDeleting, setIsDeleting] = useState(false)
  const [target, setTarget] = useState(otherLists[0]?.id ?? "")
  const cardCount = list.cards.length

  // A rejected or empty title goes back to the saved one.
  async function saveTitle() {
    if (!(await workflow.rename(list, title))) {
      setTitle(list.title)
    }
  }

  return (
    <li className="grid gap-2 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={`Title of ${list.title}`}
          value={title}
          disabled={isDisabled}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => void saveTitle()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void saveTitle()
            }
          }}
          className="h-9 min-w-40 flex-1"
        />
        <NativeSelect
          aria-label={`Status of ${list.title}`}
          value={list.taskStatus}
          disabled={isDisabled}
          onChange={(event) =>
            void workflow.changeStatus(
              list,
              event.target.value as BoardTaskStatus
            )
          }
          className="h-9 w-36"
        >
          {boardTaskStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </NativeSelect>
        <span className="w-16 font-mono text-data-sm text-muted">
          {cardCount} {cardCount === 1 ? "card" : "cards"}
        </span>
        <IconButton
          label={`Move ${list.title} up`}
          size="sm"
          icon={<ArrowUp />}
          disabled={isDisabled || isFirst}
          onClick={() => void workflow.move(list, -1)}
        />
        <IconButton
          label={`Move ${list.title} down`}
          size="sm"
          icon={<ArrowDown />}
          disabled={isDisabled || isLast}
          onClick={() => void workflow.move(list, 1)}
        />
        <IconButton
          label={`Delete ${list.title}`}
          size="sm"
          icon={<Trash />}
          className="text-danger"
          disabled={isDisabled}
          onClick={() => setIsDeleting(true)}
        />
      </div>
      {isDeleting ? (
        <div className="flex flex-wrap items-center gap-2 rounded-sm bg-danger-soft p-2 text-body">
          {cardCount > 0 ? (
            <label className="flex items-center gap-2">
              Move its {cardCount} {cardCount === 1 ? "card" : "cards"} to
              <NativeSelect
                aria-label={`Move the cards of ${list.title} to`}
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                className="h-9"
              >
                {otherLists.map((other) => (
                  <option key={other.id} value={other.id}>
                    {other.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
          ) : (
            <span>Delete this empty list?</span>
          )}
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={isDisabled}
            onClick={() =>
              void workflow.remove(list, cardCount > 0 ? target : null)
            }
          >
            Delete list
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsDeleting(false)}
          >
            Cancel
          </Button>
        </div>
      ) : null}
    </li>
  )
}

function AddListRow({
  isDisabled,
  onAdd,
}: {
  isDisabled: boolean
  onAdd: (title: string, status: BoardTaskStatus) => Promise<boolean>
}) {
  const [title, setTitle] = useState("")
  const [status, setStatus] = useState<BoardTaskStatus>("TODO")

  async function handleAdd() {
    if (await onAdd(title, status)) {
      setTitle("")
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        aria-label="New list title"
        placeholder="New list"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && title.trim()) {
            void handleAdd()
          }
        }}
        className="h-9 min-w-40 flex-1"
      />
      <NativeSelect
        aria-label="New list status"
        value={status}
        onChange={(event) => setStatus(event.target.value as BoardTaskStatus)}
        className="h-9 w-36"
      >
        {boardTaskStatuses.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <Button
        type="button"
        size="sm"
        disabled={isDisabled || !title.trim()}
        onClick={() => void handleAdd()}
      >
        <Plus />
        Add list
      </Button>
    </div>
  )
}
