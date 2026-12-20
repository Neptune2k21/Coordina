import { LinkSimple } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import { Logo } from "@/components/brand/logo"
import { Avatar, AvatarStack } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { useTweened } from "@/features/board/components/story-motion"
import { cast } from "@/features/board/model/launch-story"
import { isOnTrack, percent } from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"

export type Person = keyof typeof cast

const sizeDot = { XS: 4, S: 6, M: 8, L: 10, XL: 12, XXL: 14 } as const

/** A Coordina window: the project's trail and its team, then the view. */
export function FilmWindow({
  trail,
  children,
  className,
}: {
  trail: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid content-start overflow-hidden rounded-xl glass",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <span className="flex min-w-0 items-center gap-2 text-label text-ink-2">
          <Logo size={18} wordmark={false} />
          <span className="truncate">
            Volta <span className="text-muted">/</span> {trail}
          </span>
        </span>
        <AvatarStack people={Object.values(cast)} size="sm" />
      </div>
      {children}
    </div>
  )
}

/** A board card as the board draws it: done box, title, what it waits on, size and owner. */
export function FilmCard({
  title,
  size,
  owner,
  waitsOn,
  isDone = false,
  anchor,
  badge,
  className,
}: {
  title: string
  size: keyof typeof sizeDot
  owner?: Person | null
  waitsOn?: string | null
  isDone?: boolean
  anchor?: string
  badge?: ReactNode
  className?: string
}) {
  return (
    <article
      data-anchor={anchor}
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-2.5 gap-y-0.5 rounded-md border border-line bg-surface py-2 pr-3 pl-2.5 elevation-1",
        className
      )}
    >
      <Checkbox
        checked={isDone}
        onCheckedChange={() => undefined}
        className="mt-px self-start"
      />
      <span
        className={cn(
          "text-body-strong transition-colors duration-(--dur-state)",
          isDone && "text-muted line-through decoration-line-control"
        )}
      >
        {title}
      </span>
      {waitsOn ? (
        <div className="col-start-2 mt-0.5 animate-pop">
          <Tag tone="warn" className="max-w-full">
            <LinkSimple className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">Waiting on {waitsOn}</span>
          </Tag>
        </div>
      ) : null}
      <div className="col-start-2 mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-muted">
        <span className="inline-flex items-center gap-1.5 text-label text-ink-2">
          <i
            aria-hidden
            className="block rounded-full bg-moss"
            style={{ width: sizeDot[size], height: sizeDot[size] }}
          />
          {size}
        </span>
        {owner ? (
          <Avatar name={cast[owner].name} tone={cast[owner].tone} size="sm" />
        ) : null}
        {badge}
      </div>
    </article>
  )
}

/** A board list: its name, its count, and its cards. */
export function FilmColumn({
  title,
  count,
  children,
  className,
}: {
  title: string
  count: number
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "grid content-start gap-1.5 rounded-lg bg-tray p-2.5",
        className
      )}
    >
      <header className="flex items-center gap-2 px-1 pt-0.5">
        <span className="text-[14px] font-bold">{title}</span>
        <span className="font-mono text-data-sm text-muted">{count}</span>
      </header>
      {children}
    </section>
  )
}

/** The chance of shipping on time, counting towards its new value. */
export function ChanceFigure({
  share,
  size = "figure",
  anchor,
}: {
  share: number | null
  size?: "figure" | "display"
  anchor?: string
}) {
  const shown = useTweened(share ?? 0)
  const isGood = share !== null && isOnTrack(share)

  return (
    <span
      data-anchor={anchor}
      className={cn(
        "font-display leading-none tabular-nums transition-colors duration-(--dur-move)",
        size === "figure" ? "text-figure" : "text-[112px] tracking-[-0.04em]",
        share === null ? "text-muted" : isGood ? "text-moss" : "text-prob"
      )}
    >
      {share === null ? "–" : percent(shown)}
      <span className={size === "figure" ? "text-title-1" : "text-[56px]"}>
        %
      </span>
    </span>
  )
}
