import { FlagPennant } from "@phosphor-icons/react"
import type { EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Avatar, AvatarStack } from "@/components/ui/avatar"
import { Glider } from "@/components/ui/glider"
import { percent } from "@/features/board"
import { CardTile } from "@/features/docs/components/card-tiles"
import { DocIcon } from "@/features/docs/components/doc-icon"
import { createMention } from "@/features/docs/editor/extensions/mention"
import { mentionQuery } from "@/features/docs/editor/menu-queries"
import type { MenuKeys } from "@/features/docs/editor/typed-query"
import { useViewportTick } from "@/features/docs/hooks/use-editor-overlay"
import {
  matchedPart,
  searchMentions,
  type MentionCandidate,
} from "@/features/docs/model/mention-search"
import {
  fillOf,
  personName,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { shortDate } from "@/lib/dates"
import { cn } from "@/lib/utils"

/**
 * The menu that opens on `@`: the project's people, milestones, cards and
 * pages that match what is typed, in one list.
 */
export function MentionMenu({
  view,
  state,
  links,
  pageId,
  keysRef,
  onOpen,
}: {
  view: EditorView
  state: EditorState
  links: ProjectLinks
  pageId: string
  keysRef: MenuKeys
  /** Called when the menu opens, to read the project again. */
  onOpen: () => void
}) {
  const open = mentionQuery.of(state)
  const text = open?.query ?? ""
  const isOpen = open !== null
  const sections = useMemo(
    () => (isOpen ? searchMentions(links, text, pageId) : []),
    [isOpen, links, pageId, text]
  )
  const candidates = sections.flatMap((section) => section.candidates)
  const queryKey = open ? `${open.from}:${text}` : ""
  const [cursor, setCursor] = useState({ for: "", index: 0 })
  const index =
    cursor.for === queryKey
      ? Math.min(cursor.index, Math.max(candidates.length - 1, 0))
      : 0
  const list = useRef<HTMLDivElement>(null)
  useViewportTick(isOpen)

  const pick = (candidate: MentionCandidate) => {
    if (!open) return
    const node = createMention(
      view.state,
      candidate.kind,
      candidate.id,
      candidate.label
    )
    view.dispatch(
      view.state.tr
        .replaceWith(open.from, open.to, [node, view.state.schema.text(" ")])
        .scrollIntoView()
    )
    view.focus()
  }

  useEffect(() => {
    keysRef.current = (event) => {
      if (event.key === "Escape") {
        mentionQuery.dismiss(view)
        return true
      }
      if (candidates.length === 0) return false
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1
        setCursor({
          for: queryKey,
          index: (index + step + candidates.length) % candidates.length,
        })
        return true
      }
      if (event.key === "Enter" || event.key === "Tab") {
        pick(candidates[index])
        return true
      }
      return false
    }
    return () => {
      keysRef.current = null
    }
  })

  useEffect(() => {
    if (isOpen) onOpen()
  }, [isOpen, onOpen])

  // A name that matches nothing once a word is done is just text: let it be.
  const isDeadEnd =
    isOpen && links.isLoaded && candidates.length === 0 && text.endsWith(" ")
  useEffect(() => {
    if (isDeadEnd) mentionQuery.dismiss(view)
  }, [isDeadEnd, view])

  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [index])

  if (!open) return null

  const at = view.coordsAtPos(open.from)
  const opensUp = at.bottom + 360 > window.innerHeight

  return createPortal(
    <div
      ref={list}
      role="listbox"
      aria-label="Mention"
      onMouseDown={(event) => event.preventDefault()}
      style={{
        left: Math.min(at.left, window.innerWidth - 332),
        top: opensUp ? at.top - 8 : at.bottom + 8,
      }}
      className={cn(
        "fixed z-50 grid max-h-[340px] w-[340px] origin-top-left animate-menu-in grid-cols-[minmax(0,1fr)] gap-px overflow-y-auto rounded-md border border-line bg-surface p-1.5 elevation-2",
        opensUp && "origin-bottom-left -translate-y-full"
      )}
    >
      <Glider at={`${queryKey}:${index}:${candidates.length}`} />
      {candidates.length === 0 ? (
        <p className="px-2 py-1.5 text-caption text-muted">
          {links.isLoaded ? "Nothing by that name" : "Loading the project"}
        </p>
      ) : null}
      {sections.map((section) => (
        <div key={section.title} role="group" aria-label={section.title}>
          <p
            aria-hidden
            className="px-2 pt-1.5 pb-1 text-caption font-semibold text-muted"
          >
            {section.title}
          </p>
          {section.candidates.map((candidate) => {
            const position = candidates.indexOf(candidate)
            return (
              <button
                key={candidate.id}
                type="button"
                role="option"
                data-index={position}
                aria-selected={position === index}
                onMouseMove={() =>
                  position !== index &&
                  setCursor({ for: queryKey, index: position })
                }
                onClick={() => pick(candidate)}
                className="relative flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left outline-none active:scale-[0.985] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
              >
                <CandidateIcon candidate={candidate} links={links} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                  <MatchedName name={candidate.label} query={text} />
                </span>
                <CandidateFacts candidate={candidate} links={links} />
              </button>
            )
          })}
        </div>
      ))}
    </div>,
    document.body
  )
}

function CandidateIcon({
  candidate,
  links,
}: {
  candidate: MentionCandidate
  links: ProjectLinks
}) {
  if (candidate.kind === "person")
    return <Avatar name={candidate.label} size="sm" decorative />

  const linked = links.cards.get(candidate.id)
  return (
    <span className="grid size-[22px] shrink-0 place-items-center text-muted [&_svg]:size-[18px]">
      {candidate.kind === "page" ? (
        <DocIcon icon={links.pages.get(candidate.id)?.icon} />
      ) : linked?.card.milestoneDate ? (
        <FlagPennant aria-hidden weight="fill" className="text-prob" />
      ) : linked ? (
        <CardTile fill={fillOf(linked)} />
      ) : null}
    </span>
  )
}

/** The name, with what was typed standing out. */
function MatchedName({ name, query }: { name: string; query: string }) {
  const part = matchedPart(name, query)
  if (!part) return name
  const [from, to] = part
  return (
    <>
      {name.slice(0, from)}
      <span className="text-moss underline decoration-moss/40 decoration-2 underline-offset-3">
        {name.slice(from, to)}
      </span>
      {name.slice(to)}
    </>
  )
}

/** What helps to pick the right one: what a person has in hand, when a milestone is due, where a card is. */
function CandidateFacts({
  candidate,
  links,
}: {
  candidate: MentionCandidate
  links: ProjectLinks
}) {
  const fact = "shrink-0 text-caption text-muted"
  if (candidate.kind === "page") return null
  if (candidate.kind === "person") {
    const inHand = [...links.cards.values()].filter(
      ({ card }) =>
        !card.isCompleted &&
        card.assignees.some(({ userId }) => userId === candidate.id)
    ).length
    return (
      <span className={fact}>
        {inHand === 0
          ? "Free"
          : `${inHand} open ${inHand === 1 ? "card" : "cards"}`}
      </span>
    )
  }

  const card = links.cards.get(candidate.id)?.card
  if (card?.milestoneDate) {
    const onTime = links.milestones.get(candidate.id)?.onTime ?? null
    return (
      <span className={fact}>
        {shortDate(card.milestoneDate)}
        {onTime === null ? null : (
          <span className="font-semibold text-prob"> {percent(onTime)}%</span>
        )}
      </span>
    )
  }
  return (
    <>
      <span className={cn(fact, "max-w-24 truncate")}>{candidate.detail}</span>
      {card && card.assignees.length > 0 ? (
        <AvatarStack
          size="sm"
          max={2}
          people={card.assignees.map((assignee) => ({
            name: personName(assignee),
          }))}
        />
      ) : null}
    </>
  )
}
