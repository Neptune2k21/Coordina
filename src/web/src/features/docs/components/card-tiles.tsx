import { useState, type CSSProperties } from "react"

import { fillOf, type LinkedCard } from "@/features/docs/model/project-links"
import { cn } from "@/lib/utils"

/** Past this many, tiles would be a texture, not cards. */
const maxTiles = 240
const roomyUpTo = 60

/** One card as a tile the shape of a card. */
export function CardTile({
  fill,
  isSmall = false,
  className,
}: {
  /** From 0 to 1; see `fillOf`. */
  fill: number
  isSmall?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "relative block overflow-hidden border border-line-control bg-surface",
        isSmall ? "h-[9px] w-[7px] rounded-[2px]" : "h-4 w-3 rounded-[4px]",
        className
      )}
    >
      <span
        className="absolute inset-0 origin-bottom bg-moss transition-transform duration-(--dur-move) ease-spring-soft"
        style={{ transform: `scaleY(${fill})` }}
      />
    </span>
  )
}

/**
 * Cards in miniature, in board order with a gap between lists. The ones that
 * count stand up; the others shrink where they are, so the board keeps its
 * shape while a filter changes. The rows or mentions beside them say the same
 * in words, so screen readers skip the tiles.
 */
export function CardTiles({
  cards,
  isLit = () => true,
  pointedId = null,
  onPoint,
  onPick,
  className,
}: {
  cards: LinkedCard[]
  isLit?: (cardId: string) => boolean
  pointedId?: string | null
  onPoint?: (cardId: string | null) => void
  onPick: (cardId: string) => void
  className?: string
}) {
  const [caption, setCaption] = useState<{
    title: string
    at: number
    lean: number
  } | null>(null)
  if (cards.length === 0 || cards.length > maxTiles) return null

  const isSmall = cards.length > roomyUpTo
  const lists = [...new Set(cards.map(({ list }) => list.id))].map((id) =>
    cards.filter(({ list }) => list.id === id)
  )
  const order = new Map(cards.map(({ card }, index) => [card.id, index]))

  return (
    <div
      aria-hidden
      data-card-tiles
      onMouseLeave={() => {
        setCaption(null)
        onPoint?.(null)
      }}
      className={cn(
        "relative -ml-0.5 flex flex-wrap gap-x-2.5 gap-y-1",
        className
      )}
    >
      {caption ? (
        <span
          className="pointer-events-none absolute bottom-full z-10 mb-1.5 max-w-60 animate-fade-in truncate rounded-sm bg-ink px-2 py-1 text-caption font-semibold text-bg transition-[left,transform] duration-(--dur-state) ease-spring-soft"
          style={{
            left: caption.at,
            transform: `translateX(${-caption.lean * 100}%)`,
          }}
        >
          {caption.title}
        </span>
      ) : null}
      {lists.map((tiles) => (
        <span key={tiles[0].list.id} className="flex flex-wrap">
          {tiles.map((linked) => {
            const { id, title } = linked.card
            const lit = isLit(id)
            return (
              <button
                key={id}
                type="button"
                tabIndex={-1}
                data-lit={lit}
                data-pointed={pointedId === id}
                style={
                  {
                    "--wait": `${Math.min((order.get(id) ?? 0) * 8, 160)}ms`,
                  } as CSSProperties
                }
                onMouseEnter={({ currentTarget }) => {
                  const strip = currentTarget.closest("[data-card-tiles]")!
                  const box = strip.getBoundingClientRect()
                  const tile = currentTarget.getBoundingClientRect()
                  const at = tile.left + tile.width / 2 - box.left
                  setCaption({ title, at, lean: at / box.width })
                  onPoint?.(id)
                }}
                onClick={() => onPick(id)}
                className={cn(
                  "cursor-pointer transition-[transform,opacity] duration-(--dur-state) ease-spring outline-none motion-safe:[transition-delay:var(--wait)]",
                  "data-[lit=false]:scale-[0.45] data-[lit=false]:opacity-45",
                  "data-[pointed=true]:-translate-y-[3px] data-[pointed=true]:scale-125 data-[pointed=true]:opacity-100 data-[pointed=true]:[transition-delay:0ms]",
                  isSmall ? "px-px py-0.5" : "px-[2px] py-0.5"
                )}
              >
                <CardTile fill={fillOf(linked)} isSmall={isSmall} />
              </button>
            )
          })}
        </span>
      ))}
    </div>
  )
}
