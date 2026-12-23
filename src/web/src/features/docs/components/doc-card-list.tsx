import {
  ArrowCounterClockwise,
  FlagPennant,
  Users,
} from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"
import { useRef, useState, type ComponentProps, type ReactNode } from "react"

import { Avatar, AvatarStack } from "@/components/ui/avatar"
import { Picker, type PickerOption } from "@/components/ui/picker"
import { CardId } from "@/components/ui/card-id"
import { CardTile } from "@/components/ui/card-tile"
import { CardTiles } from "@/features/docs/components/card-tiles"
import type { OpenTarget } from "@/features/docs/components/mention-chip"
import { filterOf } from "@/features/docs/editor/extensions/card-list"
import {
  fillOf,
  fillOfList,
  cardsMatching,
  personName,
  type CardFilter,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { shortDate } from "@/lib/dates"
import { useListMotion } from "@/lib/use-list-motion"
import { cn } from "@/lib/utils"

const shortList = 8
const longList = 100
const noFilter: CardFilter = {
  milestoneId: null,
  listId: null,
  assigneeId: null,
}

/**
 * Cards of the board that match the block's filter. The filter reads as a
 * sentence, with the whole board in miniature above it, where no menu covers
 * it: pointing at a choice lights up the cards it would bring.
 */
export function DocCardList({
  node,
  links,
  isEditable,
  onFilter,
  onOpen,
}: {
  node: Node
  links: ProjectLinks
  isEditable: boolean
  onFilter: (filter: CardFilter) => void
  onOpen: OpenTarget
}) {
  const filter = filterOf(node)
  const [preview, setPreview] = useState<CardFilter | null>(null)
  const [pointedId, setPointedId] = useState<string | null>(null)
  const [isLong, setIsLong] = useState(false)
  const rows = useRef<HTMLUListElement>(null)
  useListMotion(rows)

  const everything = [...links.cards.values()]
  const cards = cardsMatching(links, filter)
  const lit = preview ? cardsMatching(links, preview) : cards
  const litIds = new Set(lit.map(({ card }) => card.id))
  const done = lit.filter(({ card }) => card.isCompleted).length
  const shown = cards.slice(0, isLong ? longList : shortList)
  const isFiltered = Object.values(filter).some(Boolean)

  return (
    <section
      aria-label="Cards"
      onMouseLeave={() => setPointedId(null)}
      className="grid grid-cols-[minmax(0,1fr)]"
    >
      <header className="grid gap-2 px-4 pt-3.5 pb-2.5">
        {everything.length > 0 ? (
          <div className="flex items-end gap-4">
            <CardTiles
              cards={everything}
              isLit={(id) => litIds.has(id)}
              pointedId={pointedId}
              onPoint={setPointedId}
              onPick={(id) => onOpen("card", id)}
              className="flex-1"
            />
            <span className="ml-auto shrink-0 text-label font-normal text-muted">
              <span
                key={`${done}/${lit.length}`}
                className="inline-block animate-rise"
              >
                {lit.length === 0 ? "No card" : `${done} of ${lit.length} done`}
              </span>
            </span>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-body text-ink-2">
          <span className="text-title-3 text-ink">Cards</span>
          <FilterPhrases
            filter={filter}
            links={links}
            isEditable={isEditable}
            onFilter={onFilter}
            onPreview={(next) => {
              setPreview(next)
              setPointedId(null)
            }}
          />
          {isEditable && isFiltered ? (
            <button
              type="button"
              aria-label="Show all cards"
              title="Show all cards"
              onClick={() => onFilter(noFilter)}
              className="group/all grid size-7 animate-pop place-items-center rounded-full text-muted outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
            >
              <ArrowCounterClockwise
                aria-hidden
                className="size-4 transition-transform duration-(--dur-move) ease-spring group-hover/all:-rotate-180"
              />
            </button>
          ) : null}
        </div>
      </header>
      {cards.length > 0 ? (
        <ul ref={rows} className="grid border-t border-line">
          {shown.map((linked) => (
            <li key={linked.card.id} data-key={linked.card.id}>
              <button
                type="button"
                data-pointed={pointedId === linked.card.id}
                onMouseEnter={() => setPointedId(linked.card.id)}
                onClick={() => onOpen("card", linked.card.id)}
                className="group/row flex w-full items-center gap-3 rounded-sm px-2.5 py-1.5 text-left text-[15px] transition-[background-color,scale] duration-(--dur-press) outline-none focus-visible:shadow-(--focus-ring) active:scale-[0.99] data-[pointed=true]:bg-tray"
              >
                <CardTile fill={fillOf(linked)} className="shrink-0" />
                <CardId>{linked.card.identifier}</CardId>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate transition-transform duration-(--dur-state) ease-spring-soft group-data-[pointed=true]/row:translate-x-0.5",
                    linked.card.isCompleted && "text-muted"
                  )}
                >
                  {linked.card.title}
                </span>
                {linked.card.milestoneDate ? (
                  <span className="flex items-center gap-1 text-caption font-semibold text-prob">
                    <FlagPennant aria-hidden weight="fill" />
                    {shortDate(linked.card.milestoneDate)}
                  </span>
                ) : null}
                <AvatarStack
                  size="sm"
                  max={3}
                  people={linked.card.assignees.map((assignee) => ({
                    name: personName(assignee),
                  }))}
                />
                {filter.listId ? null : (
                  <span className="w-24 truncate text-right text-caption text-muted max-sm:hidden">
                    {linked.list.title}
                  </span>
                )}
              </button>
            </li>
          ))}
          {cards.length > shown.length || isLong ? (
            <li data-key="more">
              <button
                type="button"
                onClick={() => setIsLong(!isLong)}
                className="w-full rounded-sm px-2.5 py-1.5 text-left text-label text-moss outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"
              >
                {isLong
                  ? "Show fewer"
                  : `Show ${cards.length - shortList} more`}
              </button>
              {isLong && cards.length > longList ? (
                <p className="px-2.5 pb-1.5 text-caption text-muted">
                  The first {longList} are here; the rest is on the board.
                </p>
              ) : null}
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="border-t border-line px-4 py-3 text-label font-normal text-muted">
          {!links.isLoaded
            ? "Loading the board"
            : everything.length === 0
              ? "The board has no cards yet. They show here as soon as it does."
              : "No card fits this. Change a word above to widen it."}
        </p>
      )}
    </section>
  )
}

/** The filter in words, each one a choice: "in To do, owned by Sam". */
function FilterPhrases({
  filter,
  links,
  isEditable,
  onFilter,
  onPreview,
}: {
  filter: CardFilter
  links: ProjectLinks
  isEditable: boolean
  onFilter: (filter: CardFilter) => void
  onPreview: (filter: CardFilter | null) => void
}) {
  const milestones = [...links.cards.values()].filter(
    ({ card }) => card.milestoneDate
  )
  const phrases: Array<{
    key: keyof CardFilter
    label: string
    word: string
    any: PickerOption<string | null>
    options: Array<PickerOption<string | null>>
  }> = [
    {
      key: "listId",
      label: "List",
      word: "in",
      any: { value: null, label: "any list" },
      options: links.lists.map((list) => ({
        value: list.id,
        label: list.title,
        icon: <CardTile fill={fillOfList(list)} />,
      })),
    },
    {
      key: "assigneeId",
      label: "Owner",
      word: "owned by",
      any: { value: null, label: "anyone", icon: <Users aria-hidden /> },
      options: [...links.members.values()].map((member) => ({
        value: member.userId,
        label: personName(member),
        icon: <Avatar name={personName(member)} size="sm" decorative />,
      })),
    },
    {
      key: "milestoneId",
      label: "Milestone",
      word: "leading to",
      any: { value: null, label: "any milestone" },
      options: milestones.map(({ card }) => ({
        value: card.id,
        label: card.title,
        icon: <FlagPennant aria-hidden weight="fill" className="text-prob" />,
      })),
    },
  ]

  return phrases.map(({ key, label, word, any, options }) => {
    const value = filter[key]
    if (value === null && (!isEditable || options.length === 0)) return null
    const chosen =
      value === null
        ? any
        : (options.find((option) => option.value === value) ?? {
            value,
            label: "something no longer there",
          })

    return (
      <span key={key} className="inline-flex min-w-0 items-center gap-1.5">
        {word}
        {isEditable ? (
          <Picker
            label={label}
            value={value}
            options={[any, ...options].map((option) => ({
              ...option,
              label:
                option.value === null
                  ? capitalised(option.label)
                  : option.label,
              detail: cardsMatching(links, { ...filter, [key]: option.value })
                .length,
            }))}
            onPoint={(pointed) =>
              onPreview(
                pointed === undefined ? null : { ...filter, [key]: pointed }
              )
            }
            onPick={(picked) => onFilter({ ...filter, [key]: picked })}
          >
            <Phrase
              aria-label={`${label}: ${chosen.label}`}
              isSet={value !== null}
            >
              <PhraseWord option={chosen} />
            </Phrase>
          </Picker>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <PhraseWord option={chosen} />
          </span>
        )}
      </span>
    )
  })
}

const capitalised = (text: string) => text[0].toUpperCase() + text.slice(1)

function PhraseWord({ option }: { option: PickerOption<string | null> }) {
  return (
    <span
      key={option.value ?? ""}
      className="inline-flex min-w-0 animate-rise items-center gap-1.5 [&>svg]:size-4"
    >
      {option.value === null ? null : option.icon}
      <span className="max-w-52 truncate">{option.label}</span>
    </span>
  )
}

function Phrase({
  isSet,
  children,
  ...props
}: ComponentProps<"button"> & { isSet: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      data-set={isSet}
      className={cn(
        "inline-flex min-h-7 min-w-0 cursor-pointer items-center rounded-full px-1 text-ink-2 underline decoration-line-control decoration-dotted decoration-[1.5px] underline-offset-4 transition-[background-color,color,padding,scale] duration-(--dur-state) ease-spring-soft outline-none",
        "hover:bg-tray hover:px-2.5 hover:text-ink hover:decoration-transparent focus-visible:shadow-(--focus-ring) active:scale-[0.96]",
        "aria-expanded:bg-tray aria-expanded:px-2.5 aria-expanded:text-ink aria-expanded:decoration-transparent",
        "data-[set=true]:bg-moss-soft data-[set=true]:px-2.5 data-[set=true]:font-semibold data-[set=true]:text-moss data-[set=true]:decoration-transparent"
      )}
      {...props}
    >
      {children}
    </button>
  )
}
