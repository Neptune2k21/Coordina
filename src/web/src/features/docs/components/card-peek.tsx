import { HourglassMedium } from "@phosphor-icons/react"
import { HoverCard } from "radix-ui"
import type { ReactElement } from "react"

import { Avatar } from "@/components/ui/avatar"
import { cardSizeHints, percent } from "@/features/board"
import { CardId } from "@/components/ui/card-id"
import { CardTile } from "@/components/ui/card-tile"
import {
  fillOf,
  personName,
  type LinkedCard,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { shortDate } from "@/lib/dates"

/** What a mentioned card is about, on hover, without leaving the page. */
export function CardPeek({
  linked,
  links,
  children,
}: {
  linked: LinkedCard
  links: ProjectLinks
  children: ReactElement
}) {
  const { card, list } = linked
  const onTime = links.milestones.get(card.id)?.onTime ?? null
  const waitingOn = card.dependencies.filter((other) => !other.isCompleted)

  return (
    <HoverCard.Root openDelay={280} closeDelay={90}>
      <HoverCard.Trigger asChild>{children}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 grid w-72 origin-(--radix-hover-card-content-transform-origin) animate-menu-in gap-2.5 rounded-md border border-line bg-surface p-3.5 text-body text-ink elevation-2"
        >
          <div className="flex items-start gap-2.5">
            <CardTile fill={fillOf(linked)} className="mt-[3px] shrink-0" />
            <div className="grid min-w-0 gap-0.5">
              <p className="line-clamp-2 text-body-strong">{card.title}</p>
              <p className="text-caption text-muted">
                <CardId className="mr-1.5">{card.identifier}</CardId>
                {[
                  list.title,
                  card.size ? cardSizeHints[card.size].toLowerCase() : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          </div>
          {card.milestoneDate ? (
            <p className="rounded-sm bg-prob-soft px-2.5 py-1.5 text-label text-prob">
              {onTime === null
                ? `Aims for ${shortDate(card.milestoneDate)}`
                : `${percent(onTime)}% chance to ship by ${shortDate(card.milestoneDate)}`}
            </p>
          ) : null}
          {card.description ? (
            <p className="line-clamp-3 text-label font-normal text-ink-2">
              {card.description}
            </p>
          ) : null}
          {waitingOn.length > 0 ? (
            <p className="flex gap-1.5 text-caption text-warn">
              <HourglassMedium aria-hidden className="size-4 shrink-0" />
              <span className="line-clamp-2">
                Waiting on {waitingOn.map((other) => other.title).join(", ")}
              </span>
            </p>
          ) : null}
          {card.assignees.length > 0 ? (
            <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
              {card.assignees.map((assignee) => (
                <li
                  key={assignee.userId}
                  className="flex min-w-0 items-center gap-1.5 text-caption text-ink-2"
                >
                  <Avatar name={personName(assignee)} size="sm" decorative />
                  <span className="truncate">{personName(assignee)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-caption text-muted">Nobody owns it yet.</p>
          )}
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  )
}
