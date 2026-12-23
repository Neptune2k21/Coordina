import { ArrowUp, FlagPennant, LinkSimple } from "@phosphor-icons/react"
import { memo } from "react"

import { Avatar, AvatarStack } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { CardId } from "@/components/ui/card-id"
import { Checkbox } from "@/components/ui/checkbox"
import {
  isBlockedCard,
  isCardDueSoon,
  isCardOverdue,
} from "@/features/board/model/board-selectors"
import { cardSizeHints } from "@/features/board/model/card-size"
import { shortDate } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { BoardCard as Card } from "@/types/task"

const sizeDot = { XS: 4, S: 6, M: 8, L: 10, XL: 12, XXL: 14 } as const

function personName(person: { name: string | null; email: string | null }) {
  return person.name ?? person.email ?? "Member"
}

type BoardCardProps = {
  card: Card
  isCritical: boolean
  isReadOnly: boolean
  onOpen: (card: Card) => void
  onToggleDone: (card: Card) => void
  onDragStart: (cardId: string) => void
}

/** A card on the board: a round check, the title, then at most four facts. */
export const BoardCard = memo(function BoardCard({
  card,
  isCritical,
  isReadOnly,
  onOpen,
  onToggleDone,
  onDragStart,
}: BoardCardProps) {
  const waitingOn = isBlockedCard(card)
    ? card.dependencies.find((dependency) => !dependency.isCompleted)
    : undefined
  const dueTone = card.isCompleted
    ? undefined
    : isCardOverdue(card)
      ? "text-danger font-semibold"
      : isCardDueSoon(card)
        ? "text-warn"
        : undefined

  return (
    <article
      draggable={!isReadOnly}
      data-card-id={card.id}
      onDragStart={(event) => {
        if (isReadOnly) {
          event.preventDefault()
          return
        }
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", card.id)
        onDragStart(card.id)
      }}
      className={cn(
        "group/card grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-2.5 gap-y-1 rounded-md border border-line bg-surface py-3 pr-3.5 pl-3 elevation-1 transition-[translate,box-shadow] duration-(--dur-state) ease-spring-soft hover:-translate-y-0.5 hover:elevation-lift",
        !isReadOnly && "cursor-grab active:cursor-grabbing"
      )}
    >
      <Checkbox
        checked={card.isCompleted}
        onCheckedChange={() => onToggleDone(card)}
        disabled={isReadOnly || Boolean(waitingOn)}
        aria-label={
          card.isCompleted ? `Reopen ${card.title}` : `Mark done: ${card.title}`
        }
        title={waitingOn ? `Waiting on ${waitingOn.title}` : undefined}
        className="mt-px self-start"
      />
      <button
        type="button"
        onClick={() => onOpen(card)}
        className={cn(
          "rounded-sm text-left text-body-strong break-words outline-none focus-visible:shadow-(--focus-ring)",
          card.isCompleted && "text-muted"
        )}
      >
        {card.title}
      </button>
      {waitingOn ? (
        <div className="col-start-2 mt-1">
          <Tag tone="warn" className="max-w-full">
            <LinkSimple className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">
              Waiting on {waitingOn.title}
            </span>
          </Tag>
        </div>
      ) : null}
      <div className="col-start-2 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-muted">
        <CardId>{card.identifier}</CardId>
        {card.size ? (
          <span
            className="inline-flex items-center gap-1.5 text-label text-ink-2"
            title={cardSizeHints[card.size]}
          >
            <i
              aria-hidden
              className="block rounded-full bg-moss"
              style={{ width: sizeDot[card.size], height: sizeDot[card.size] }}
            />
            {card.size}
          </span>
        ) : null}
        {card.priority === "HIGH" && !card.isCompleted ? (
          <span className="inline-flex items-center gap-0.5 font-semibold text-danger">
            <ArrowUp className="size-3.5" weight="bold" />
            High
          </span>
        ) : null}
        {card.assignees.length === 1 ? (
          <Avatar name={personName(card.assignees[0])} size="sm" />
        ) : card.assignees.length > 1 ? (
          <AvatarStack
            size="sm"
            max={3}
            people={card.assignees.map((assignee) => ({
              name: personName(assignee),
            }))}
          />
        ) : null}
        {card.milestoneDate ? (
          <span
            className="inline-flex items-center gap-1 font-mono text-data text-prob"
            title="Milestone target"
          >
            <FlagPennant className="size-3.5" weight="fill" />
            {shortDate(card.milestoneDate)}
          </span>
        ) : card.dueDate ? (
          <span className={cn("font-mono text-data", dueTone)}>
            {shortDate(card.dueDate)}
          </span>
        ) : null}
        {isCritical && !card.isCompleted ? (
          <span className="inline-flex items-center gap-1 font-semibold text-moss">
            <svg
              viewBox="0 0 14 6"
              aria-hidden
              className="h-1.5 w-3.5 fill-current"
            >
              <circle cx="2" cy="3" r="2" />
              <circle cx="7" cy="3" r="2" />
              <circle cx="12" cy="3" r="2" />
            </svg>
            Critical path
          </span>
        ) : null}
      </div>
    </article>
  )
})
