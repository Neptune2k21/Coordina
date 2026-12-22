import { Gavel } from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"

import { Avatar } from "@/components/ui/avatar"
import { DatePicker } from "@/components/ui/date-picker"
import { Picker } from "@/components/ui/picker"
import {
  personName,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { isDateKey, longDate } from "@/lib/dates"

export type DecisionDetails = {
  date?: string | null
  authorId?: string
  authorName?: string
}

const word =
  "inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-1.5 text-label text-ink-2 transition-[background-color,scale] duration-(--dur-state) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) active:scale-[0.96] aria-expanded:bg-tray"

/** "Decided on Mar 4, 2027 by Sam", above what was decided; the day and the person can be changed in place. */
export function DocDecisionHeader({
  node,
  links,
  isEditable,
  onChange,
}: {
  node: Node
  links: ProjectLinks
  isEditable: boolean
  onChange: (details: DecisionDetails) => void
}) {
  const date = isDateKey(node.attrs.date) ? node.attrs.date : null
  const authorId = node.attrs.authorId as string | null
  const member = authorId ? links.members.get(authorId) : undefined
  const author = member ? personName(member) : String(node.attrs.authorName)
  const day = date ? longDate(date) : isEditable ? "pick a day" : null
  const person = author || (isEditable ? "pick someone" : null)

  const dayWord = (
    <span key={date} className="animate-rise">
      {day}
    </span>
  )
  const personWord = (
    <span
      key={authorId}
      className="inline-flex animate-rise items-center gap-1.5"
    >
      {author ? <Avatar name={author} size="sm" decorative /> : null}
      {person}
    </span>
  )

  return (
    <div className="flex flex-wrap items-center gap-x-1 text-label text-ink-2">
      <span className="doc-decision-seal mr-1.5 grid size-8 place-items-center rounded-full bg-moss text-on-moss">
        <Gavel aria-hidden weight="fill" className="size-[18px]" />
      </span>
      <span className="text-moss">Decided</span>
      {day ? <span className="font-normal text-muted">on</span> : null}
      {isEditable ? (
        <DatePicker value={date} onPick={(next) => onChange({ date: next })}>
          <button
            type="button"
            aria-label={`Decided on: ${day}`}
            className={word}
          >
            {dayWord}
          </button>
        </DatePicker>
      ) : (
        dayWord
      )}
      {person ? <span className="font-normal text-muted">by</span> : null}
      {isEditable ? (
        <Picker<string | null>
          label="Decided by"
          value={authorId}
          options={[...links.members.values()].map((option) => ({
            value: option.userId,
            label: personName(option),
            icon: <Avatar name={personName(option)} size="sm" decorative />,
          }))}
          onPick={(picked) => {
            const chosen = picked ? links.members.get(picked) : undefined
            if (chosen)
              onChange({
                authorId: chosen.userId,
                authorName: personName(chosen),
              })
          }}
        >
          <button
            type="button"
            aria-label={`Decided by: ${person}`}
            className={word}
          >
            {personWord}
          </button>
        </Picker>
      ) : (
        personWord
      )}
    </div>
  )
}
