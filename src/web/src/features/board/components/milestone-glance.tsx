import { ArrowRight, CaretRight } from "@phosphor-icons/react"

import { Tag } from "@/components/ui/badge"
import { MiniForecast } from "@/features/board/components/forecast-field"
import { useMilestoneForecast } from "@/features/board/hooks/use-milestone-forecast"
import { shortDate } from "@/features/board/model/board-format"
import {
  isOnTrack,
  milestoneStatusLabels,
  milestoneStatusTone,
  percent,
} from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"
import type { BoardMilestone } from "@/types/task"

/** The chance of making the target, as the row's headline. */
export function OnTimeFigure({ milestone }: { milestone: BoardMilestone }) {
  if (milestone.onTime === null || milestone.status === "COMPLETED") {
    return (
      <span className="text-caption text-muted">
        target {shortDate(milestone.targetDate)}
      </span>
    )
  }

  return (
    <span className="text-[14px] whitespace-nowrap text-ink-2">
      <b
        className={cn(
          "font-display text-title-3",
          isOnTrack(milestone.onTime) ? "text-moss" : "text-prob"
        )}
      >
        {percent(milestone.onTime)}%
      </b>{" "}
      by {shortDate(milestone.targetDate)}
    </span>
  )
}

export function LikelyDates({
  milestone,
  className,
}: {
  milestone: BoardMilestone
  className?: string
}) {
  if (!milestone.forecastDate) {
    return null
  }

  return (
    <span
      className={cn(
        "font-mono text-data whitespace-nowrap text-muted",
        className
      )}
    >
      likely {shortDate(milestone.forecastDate)}
      {milestone.commitDate
        ? ` · safe bet ${shortDate(milestone.commitDate)}`
        : ""}
    </span>
  )
}

export function MilestoneStatusTag({
  milestone,
}: {
  milestone: BoardMilestone
}) {
  return <MilestoneStatusTagFor status={milestone.status} />
}

export function MilestoneStatusTagFor({
  status,
}: {
  status: BoardMilestone["status"]
}) {
  return (
    <Tag tone={milestoneStatusTone[status]} dot>
      {milestoneStatusLabels[status]}
    </Tag>
  )
}

/** A milestone on one line, read outside its project: a click opens its forecast there. */
export function MilestoneGlance({
  milestone,
  context,
  icon,
  onOpen,
}: {
  milestone: BoardMilestone
  context: string
  icon?: React.ReactNode
  onOpen: () => void
}) {
  const { dots, targetDay } = useMilestoneForecast(milestone)

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md border border-line bg-surface px-3.5 py-2.5 text-left elevation-1 transition-[translate,box-shadow] duration-(--dur-state) ease-spring-soft outline-none hover:-translate-y-0.5 hover:elevation-lift focus-visible:shadow-(--focus-ring)"
    >
      {dots.length > 0 ? (
        <MiniForecast dots={dots} targetDay={targetDay} />
      ) : null}
      <span className="grid min-w-0 flex-1 basis-40">
        <span className="truncate text-body-strong">{milestone.title}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
          {icon}
          <span className="truncate">{context}</span>
        </span>
      </span>
      <OnTimeFigure milestone={milestone} />
      <LikelyDates milestone={milestone} className="max-md:hidden" />
      <MilestoneStatusTag milestone={milestone} />
      <CaretRight className="size-4 text-muted transition-transform duration-(--dur-state) group-hover:translate-x-0.5" />
    </button>
  )
}

/** How a change moves the chance of making the target: before, after, and the dates it gives. */
export function ChanceShift({
  before,
  after,
  detail,
}: {
  before: number
  after: number
  detail: string
}) {
  const tone = (share: number) => (isOnTrack(share) ? "text-moss" : "text-prob")

  return (
    <div className="grid gap-1 rounded-md bg-surface-2 px-4 py-3.5">
      <p className="text-label text-ink-2">Chance of shipping on time</p>
      <p className="flex items-center gap-3 font-display text-title-1">
        <span className={tone(before)}>{percent(before)}%</span>
        <ArrowRight className="size-5 text-muted" aria-label="to" />
        <span className={tone(after)}>{percent(after)}%</span>
      </p>
      <p className="font-mono text-data text-muted">{detail}</p>
    </div>
  )
}
