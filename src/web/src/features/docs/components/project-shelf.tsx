import { At, Gavel } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import { Avatar } from "@/components/ui/avatar"
import { CardTile } from "@/features/docs/components/card-tiles"
import type { DocBlock } from "@/features/docs/editor/extension"
import {
  fillOf,
  personName,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { shortDate, todayDateKey } from "@/lib/dates"

/**
 * What only a Coordina page can hold, first in the `/` menu: each block shown
 * with the project's own people and cards, not as one more line of the list.
 */
export function ProjectShelf({
  blocks,
  links,
  selected,
  onPoint,
  onPick,
}: {
  blocks: DocBlock[]
  links: ProjectLinks
  /** The block the keyboard is on, if it is one of these. */
  selected: number
  onPoint: (index: number) => void
  onPick: (block: DocBlock) => void
}) {
  const previews: Record<string, ReactNode> = {
    mention: <People links={links} />,
    "card-list": <Board links={links} />,
    decision: <Decision />,
  }

  return (
    <div
      role="group"
      aria-label="From your project"
      className="mb-1 grid grid-cols-3 gap-1"
    >
      {blocks.map((block, index) => (
        <button
          key={block.id}
          type="button"
          role="option"
          data-index={index}
          aria-selected={index === selected}
          title={block.description}
          onMouseMove={() => index !== selected && onPoint(index)}
          onClick={() => onPick(block)}
          className="group/tile relative grid justify-items-center gap-2 rounded-sm bg-moss-soft/60 px-1 pt-3.5 pb-2 outline-none active:scale-[0.96] aria-selected:bg-moss-soft aria-selected:shadow-[inset_0_0_0_1.5px_var(--moss)] motion-safe:transition-[background-color,box-shadow,scale] motion-safe:duration-(--dur-state) motion-safe:ease-spring-soft"
        >
          <span className="flex h-7 items-center justify-center transition-transform duration-(--dur-state) ease-spring group-aria-selected/tile:-translate-y-0.5 group-aria-selected/tile:scale-110">
            {previews[block.id]}
          </span>
          <span className="text-label text-ink">{block.label}</span>
        </button>
      ))}
    </div>
  )
}

function People({ links }: { links: ProjectLinks }) {
  const people = [...links.members.values()].slice(0, 3)
  if (people.length === 0)
    return <At aria-hidden weight="bold" className="size-6 text-moss" />
  return (
    <>
      <At aria-hidden weight="bold" className="mr-1 size-4 text-moss" />
      {people.map((member, index) => (
        <span
          key={member.userId}
          className={
            index === 0
              ? "flex"
              : "-ml-2 flex transition-[margin] duration-(--dur-state) ease-spring-soft group-aria-selected/tile:-ml-1"
          }
        >
          <Avatar name={personName(member)} size="sm" decorative />
        </span>
      ))}
    </>
  )
}

/** The project's own board, a few cards per list. */
function Board({ links }: { links: ProjectLinks }) {
  const lists = links.lists
    .map((list) =>
      [...links.cards.values()]
        .filter((linked) => linked.list.id === list.id)
        .slice(0, 3)
    )
    .filter((cards) => cards.length > 0)
    .slice(0, 4)
  if (lists.length === 0)
    return <span className="text-caption text-muted">No cards yet</span>
  return (
    <span className="flex items-start gap-1 transition-[gap] duration-(--dur-state) ease-spring-soft group-aria-selected/tile:gap-1.5">
      {lists.map((cards) => (
        <span key={cards[0].list.id} className="grid gap-0.5">
          {cards.map((linked) => (
            <CardTile key={linked.card.id} fill={fillOf(linked)} isSmall />
          ))}
        </span>
      ))}
    </span>
  )
}

function Decision() {
  return (
    <>
      <Gavel
        aria-hidden
        weight="fill"
        className="mr-1.5 size-5 origin-bottom-left text-moss transition-transform duration-(--dur-state) ease-spring group-aria-selected/tile:-rotate-[18deg]"
      />
      <span className="text-caption font-semibold text-ink-2">
        {shortDate(todayDateKey())}
      </span>
    </>
  )
}
