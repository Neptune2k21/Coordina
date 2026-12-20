import { Plus } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { BoardCard } from "@/features/board/components/board-card"
import { cn } from "@/lib/utils"
import type { BoardCard as Card, BoardList } from "@/types/task"

type BoardListColumnProps = {
  criticalCardIds: ReadonlySet<string>
  draggingCardId: string | null
  isQuickAdding: boolean
  isReadOnly: boolean
  isSaving: boolean
  list: BoardList
  totalCardCount: number
  onCardClick: (card: Card) => void
  onDragCard: (cardId: string) => void
  onDropCard: (cardId: string) => void
  onQuickAdd: (title: string) => void
  onRename: (title: string) => void
  onToggleDone: (card: Card) => void
  onToggleQuickAdd: () => void
  wipLimit?: number
}

/** A list on the board: a shallow tray with its title, a count and the cards. */
export function BoardListColumn({
  criticalCardIds,
  draggingCardId,
  isQuickAdding,
  isReadOnly,
  isSaving,
  list,
  totalCardCount,
  onCardClick,
  onDragCard,
  onDropCard,
  onQuickAdd,
  onRename,
  onToggleDone,
  onToggleQuickAdd,
  wipLimit,
}: BoardListColumnProps) {
  const [title, setTitle] = useState(list.title)
  const [isDragOver, setIsDragOver] = useState(false)
  const hasFilteredCount = totalCardCount !== list.cards.length
  const isOverWipLimit = Boolean(wipLimit && totalCardCount > wipLimit)

  useEffect(() => {
    queueMicrotask(() => setTitle(list.title))
  }, [list.title])

  return (
    <section
      data-slot="board-column"
      aria-label={list.title}
      className={cn(
        "flex w-[280px] shrink-0 flex-col rounded-lg bg-tray transition-shadow duration-(--dur-state)",
        isOverWipLimit && "shadow-[inset_0_0_0_1.5px_var(--warn)]",
        isDragOver && "shadow-[inset_0_0_0_2px_var(--moss)]"
      )}
      onDragOver={(event) => {
        if (isReadOnly) {
          return
        }

        event.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={(event) => {
        const relatedTarget = event.relatedTarget

        if (
          !(relatedTarget instanceof Node) ||
          !event.currentTarget.contains(relatedTarget)
        ) {
          setIsDragOver(false)
        }
      }}
      onDrop={(event) => {
        if (isReadOnly) {
          return
        }

        event.preventDefault()
        setIsDragOver(false)
        const cardId =
          event.dataTransfer.getData("text/plain") || draggingCardId

        if (cardId) {
          onDropCard(cardId)
        }
      }}
    >
      <header className="flex shrink-0 items-center gap-2 px-2.5 pt-2.5 pb-1.5">
        <Input
          aria-label="List title"
          value={title}
          disabled={isReadOnly}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => title !== list.title && onRename(title)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur()
            }
          }}
          className="h-8 border-transparent bg-transparent px-1.5 text-[14px] font-bold shadow-none! hover:bg-surface/60 focus-visible:bg-surface focus-visible:shadow-(--focus-ring)! disabled:opacity-100"
        />
        <span
          className={cn(
            "rounded-full bg-surface px-2 font-mono text-data-sm leading-4 text-muted elevation-1",
            isOverWipLimit && "bg-warn-soft text-warn"
          )}
          title={
            wipLimit
              ? `Work in progress ${totalCardCount} of ${wipLimit}`
              : undefined
          }
        >
          {hasFilteredCount
            ? `${list.cards.length}/${totalCardCount}`
            : totalCardCount}
          {wipLimit && !hasFilteredCount ? `/${wipLimit}` : ""}
        </span>
      </header>
      <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-2.5 pb-1">
        {list.cards.map((card) => (
          <BoardCard
            key={card.id}
            card={card}
            isCritical={criticalCardIds.has(card.id)}
            isReadOnly={isReadOnly}
            onOpen={onCardClick}
            onToggleDone={onToggleDone}
            onDragStart={onDragCard}
          />
        ))}
        {list.cards.length === 0 && hasFilteredCount ? (
          <p className="px-1.5 py-4 text-center text-caption text-muted">
            No matching card
          </p>
        ) : null}
      </div>
      {!isReadOnly ? (
        <div className="shrink-0 px-2.5 pt-1 pb-2.5">
          {isQuickAdding ? (
            <QuickAddForm
              isSaving={isSaving}
              onCancel={onToggleQuickAdd}
              onSubmit={onQuickAdd}
            />
          ) : (
            <button
              type="button"
              onClick={onToggleQuickAdd}
              className="flex h-9 w-full items-center gap-1.5 rounded-sm px-2.5 text-[14px] font-semibold text-muted transition-colors duration-(--dur-state) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
            >
              <Plus className="size-4" />
              Add a card
            </button>
          )}
        </div>
      ) : null}
    </section>
  )
}

// Keeps what is being typed here, so typing does not re-render the whole board.
function QuickAddForm({
  isSaving,
  onCancel,
  onSubmit,
}: {
  isSaving: boolean
  onCancel: () => void
  onSubmit: (title: string) => void
}) {
  const [title, setTitle] = useState("")

  return (
    <form
      className="grid gap-2 rounded-md border border-line bg-surface p-2 elevation-1"
      onSubmit={(event) => {
        event.preventDefault()
        if (title.trim()) {
          onSubmit(title)
          setTitle("")
        }
      }}
    >
      <Input
        value={title}
        autoFocus
        aria-label="Card title"
        placeholder="What needs doing?"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onCancel()
          }
        }}
      />
      <div className="flex justify-end gap-1.5">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="primary"
          disabled={!title.trim() || isSaving}
        >
          Add card
        </Button>
      </div>
    </form>
  )
}
