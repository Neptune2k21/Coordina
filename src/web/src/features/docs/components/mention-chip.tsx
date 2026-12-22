import { Circle, FlagPennant, LockSimple } from "@phosphor-icons/react"
import type { ComponentProps } from "react"

import { Avatar } from "@/components/ui/avatar"
import { percent } from "@/features/board"
import { CardPeek } from "@/features/docs/components/card-peek"
import { CardTile } from "@/features/docs/components/card-tiles"
import { DocIcon } from "@/features/docs/components/doc-icon"
import {
  fillOf,
  personName,
  type MentionKind,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { titleOf } from "@/features/docs/model/doc-tree"
import { shortDate } from "@/lib/dates"

/** Where a click on something of the project leads. */
export type OpenTarget = (kind: "card" | "page", id: string) => void

/** A person, card, milestone or page named in the text, as it is now. */
export function MentionChip({
  kind,
  id,
  label,
  links,
  onOpen,
}: {
  kind: MentionKind
  id: string
  /** The name it was written with, for what is gone or not loaded yet. */
  label: string
  links: ProjectLinks
  onOpen: OpenTarget
}) {
  if (kind === "person") {
    const member = links.members.get(id)
    const name = member ? personName(member) : label || "Someone"
    return (
      <span
        className="doc-mention"
        data-gone={(links.isLoaded && !member) || undefined}
        title={
          links.isLoaded && !member ? "No longer in the workspace" : undefined
        }
      >
        <Avatar name={name} size="sm" decorative className="doc-mention-face" />
        {name}
      </span>
    )
  }

  if (kind === "page") {
    const page = links.pages.get(id)
    if (!page)
      return (
        <span className="doc-mention" data-gone={links.isLoaded || undefined}>
          <LockSimple aria-hidden />
          {links.isLoaded ? "A page you cannot open" : "A page"}
        </span>
      )
    return (
      <Chip onClick={() => onOpen("page", id)}>
        <DocIcon icon={page.icon} kind={page.kind} />
        {titleOf(page)}
      </Chip>
    )
  }

  const linked = links.cards.get(id)
  if (!linked)
    return (
      <span
        className="doc-mention"
        data-gone={links.isLoaded || undefined}
        title={links.isLoaded ? "This card was deleted" : undefined}
      >
        <Circle aria-hidden />
        {label || "A card"}
      </span>
    )

  const { card } = linked
  const onTime = links.milestones.get(id)?.onTime ?? null
  return (
    <CardPeek linked={linked} links={links}>
      <Chip
        data-card={id}
        data-done={card.isCompleted || undefined}
        onClick={() => onOpen("card", id)}
      >
        {card.milestoneDate ? (
          <FlagPennant aria-hidden weight="fill" className="text-prob" />
        ) : (
          <CardTile fill={fillOf(linked)} className="doc-mention-tile" />
        )}
        <span className="doc-mention-name">{card.title}</span>
        {card.milestoneDate ? (
          <span className="doc-mention-fact">
            {shortDate(card.milestoneDate)}
            {onTime === null ? null : (
              <span className="text-prob"> {percent(onTime)}%</span>
            )}
          </span>
        ) : card.size ? (
          <span className="doc-mention-fact">{card.size}</span>
        ) : null}
        {card.assignees.slice(0, 2).map((assignee) => (
          <Avatar
            key={assignee.userId}
            name={personName(assignee)}
            size="sm"
            decorative
            className="doc-mention-face"
          />
        ))}
      </Chip>
    </CardPeek>
  )
}

function Chip(props: ComponentProps<"button">) {
  return <button type="button" className="doc-mention" {...props} />
}
