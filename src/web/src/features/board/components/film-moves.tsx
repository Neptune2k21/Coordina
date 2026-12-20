import { Plus } from "@phosphor-icons/react"
import { useMemo, useRef, type ReactNode } from "react"

import { Avatar } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ChanceFigure,
  FilmCard,
  FilmColumn,
} from "@/features/board/components/film-parts"
import { ForecastField } from "@/features/board/components/forecast-field"
import { StoryCursor } from "@/features/board/components/story-cursor"
import { useLayoutChanges } from "@/features/board/components/story-motion"
import {
  landing,
  movesCurve,
  weekDays,
  type MovesFrame,
} from "@/features/board/model/film-story"
import { chanceBy, forecastDots } from "@/features/board/model/forecast-dots"
import {
  cast,
  lastStoryDay,
  showDay,
  storyToday,
} from "@/features/board/model/launch-story"
import { cn } from "@/lib/utils"

const doing = [
  { title: "Pricing page", size: "S", owner: "sam" },
  { title: "Push notifications", size: "M", owner: "jun" },
  { title: "Checkout flow", size: "L", owner: "sam" },
] as const

/** A week in fast motion: Jun's own view, the board, and the odds keeping up. */
export function MovesScene({
  frame,
  isStill,
}: {
  frame: MovesFrame
  isStill: boolean
}) {
  const scene = useRef<HTMLDivElement>(null)
  const layout = useLayoutChanges(scene)
  const curve = movesCurve(frame)
  const dots = useMemo(() => forecastDots(curve), [curve])
  const isLanded = (title: string) =>
    landing.slice(0, frame.done).some((done) => done === title)
  const pushDone = isLanded("Push notifications")
  const checkoutDone = isLanded("Checkout flow")

  return (
    <div ref={scene} className="relative h-full px-12 py-10">
      <span
        key={frame.day}
        className="absolute top-10 left-1/2 -translate-x-1/2 animate-pop rounded-full bg-ink px-3.5 py-1 font-mono text-data text-bg shadow-(--shadow-1)"
      >
        {weekDays[frame.day]}
      </span>

      <div className="grid h-full grid-cols-[340px_1fr] gap-6 pt-10">
        <section className="grid content-start gap-4 rounded-xl p-5 glass">
          <header className="flex items-center justify-between">
            <h3 className="font-display text-title-2">My work</h3>
            <Avatar name={cast.jun.name} tone={cast.jun.tone} />
          </header>
          <WorkGroup title="Now">
            {pushDone ? (
              <WorkRow title="Offline mode" project="Volta app" />
            ) : (
              <WorkRow
                title="Push notifications"
                project="Volta app"
                anchor="work-now"
                check="work-check"
              />
            )}
          </WorkGroup>
          <WorkGroup title="Next">
            {checkoutDone ? (
              <WorkRow
                title="Store listing"
                project="Volta app"
                anchor="work-ready"
                badge={<Tag tone="moss">Ready</Tag>}
                className="animate-pop"
              />
            ) : null}
            <WorkRow title="Onboarding emails" project="Website" />
          </WorkGroup>
          <WorkGroup title="Blocked" hint="Yours, waiting on another card.">
            {checkoutDone ? (
              <p className="px-1 text-caption text-muted">Nothing blocked.</p>
            ) : (
              <WorkRow
                title="Store listing"
                project="Volta app"
                reason="waiting on Checkout flow"
              />
            )}
          </WorkGroup>
        </section>

        <div className="grid min-w-0 grid-rows-[auto_1fr] gap-4">
          <div className="grid grid-cols-[auto_1fr] items-end gap-6 rounded-xl px-6 py-4 glass">
            <span className="grid gap-1">
              <span className="text-label text-muted">Trade show launch</span>
              <ChanceFigure share={chanceBy(curve, showDay)} />
              <span className="text-caption text-ink-2">by Mar 15</span>
            </span>
            <ForecastField
              dots={dots}
              targetDay={showDay}
              onTargetChange={() => undefined}
              today={storyToday}
              lastDay={lastStoryDay}
              height={150}
            />
          </div>

          <div className="grid grid-cols-3 items-start gap-3">
            <FilmColumn title="To do" count={frame.hasNewWork ? 3 : 2}>
              <FilmCard title="Sync conflicts" size="M" />
              <FilmCard title="Store listing" size="S" owner="jun" />
              {frame.hasNewWork ? (
                <FilmCard
                  title="App Store review"
                  size="L"
                  owner="sam"
                  className="animate-pop ring-2 ring-warn"
                  badge={<Tag tone="warn">New</Tag>}
                />
              ) : (
                <span
                  data-anchor="add-card"
                  className="flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-[14px] font-semibold text-muted"
                >
                  <Plus className="size-4" />
                  Add a card
                </span>
              )}
            </FilmColumn>
            <FilmColumn
              title="Doing"
              count={doing.filter((card) => !isLanded(card.title)).length}
            >
              {doing
                .filter((card) => !isLanded(card.title))
                .map((card) => (
                  <FilmCard key={card.title} {...card} />
                ))}
            </FilmColumn>
            <FilmColumn title="Done" count={1 + frame.done}>
              {landing
                .slice(0, frame.done)
                .reverse()
                .map((title) => {
                  const card = doing.find(
                    (candidate) => candidate.title === title
                  )!
                  return (
                    <FilmCard
                      key={title}
                      {...card}
                      isDone
                      className="animate-pop"
                    />
                  )
                })}
              <FilmCard title="Brand kit" size="S" owner="nadia" isDone />
            </FilmColumn>
          </div>
        </div>
      </div>

      {isStill ? null : (
        <>
          <StoryCursor
            scene={scene}
            name={cast.jun.name}
            tone={cast.jun.tone}
            cursor={frame.cursors.jun}
            layout={layout}
          />
          <StoryCursor
            scene={scene}
            name={cast.sam.name}
            tone={cast.sam.tone}
            cursor={frame.cursors.sam}
            layout={layout}
          />
        </>
      )}
    </div>
  )
}

function WorkGroup({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <p className="flex flex-wrap items-baseline gap-x-2 px-1">
        <span className="text-label text-ink-2">{title}</span>
        {hint ? <span className="text-caption text-muted">{hint}</span> : null}
      </p>
      <ul className="grid divide-y divide-line overflow-hidden rounded-md border border-line bg-surface elevation-1">
        {children}
      </ul>
    </div>
  )
}

function WorkRow({
  title,
  project,
  reason,
  anchor,
  check,
  badge,
  className,
}: {
  title: string
  project: string
  reason?: string
  anchor?: string
  check?: string
  badge?: ReactNode
  className?: string
}) {
  return (
    <li
      data-anchor={anchor}
      className={cn("flex items-center gap-2.5 px-3 py-2.5", className)}
    >
      {check ? (
        <span data-anchor={check}>
          <Checkbox checked={false} onCheckedChange={() => undefined} />
        </span>
      ) : null}
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-body-strong">{title}</span>
        <span className="flex items-center gap-1.5 text-caption text-muted">
          <i
            className={cn(
              "size-2 rounded-full",
              project === "Website" ? "bg-project-sky" : "bg-project-violet"
            )}
          />
          {project}
          {reason ? <span className="truncate">· {reason}</span> : null}
        </span>
      </span>
      {badge}
    </li>
  )
}
