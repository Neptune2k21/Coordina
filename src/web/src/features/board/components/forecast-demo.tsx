import { useMemo, useState } from "react"

import { MilestoneStatusTagFor } from "@/features/board/components/milestone-glance"
import { ForecastField } from "@/features/board/components/forecast-field"
import { shortDate } from "@/features/board/model/board-format"
import { todayDateKey } from "@/features/board/model/dates"
import {
  addDays,
  chanceBy,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import { isOnTrack, percent } from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"

// A launch about a month out: one chance in two by day 24, a safe bet by 31.
const demoCurve = [
  { day: 13, share: 0 },
  { day: 18, share: 0.1 },
  { day: 24, share: 0.5 },
  { day: 31, share: 0.85 },
  { day: 36, share: 0.95 },
  { day: 41, share: 1 },
]

/** A sample milestone's forecast, live: drag the target and the odds move, as in a real project. */
export function ForecastDemo({ className }: { className?: string }) {
  const today = useMemo(() => todayDateKey(), [])
  const dots = useMemo(() => forecastDots(demoCurve), [])
  const [targetDay, setTargetDay] = useState(27)
  const share = chanceBy(demoCurve, targetDay)
  const isGood = isOnTrack(share)

  return (
    <figure
      aria-label="A sample milestone forecast"
      className={cn("grid gap-4 rounded-xl p-5 glass sm:p-6", className)}
    >
      <figcaption className="flex items-start justify-between gap-3">
        <span className="grid gap-0.5">
          <span className="text-label text-muted">Milestone</span>
          <span className="font-display text-title-3">Public launch</span>
        </span>
        <MilestoneStatusTagFor status={isGood ? "ON_TRACK" : "AT_RISK"} />
      </figcaption>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={cn(
            "font-display text-figure leading-none tabular-nums",
            isGood ? "text-moss" : "text-prob"
          )}
        >
          {percent(share)}
          <span className="text-title-1">%</span>
        </span>
        <span className="text-body-lg text-ink-2">
          chance to ship by{" "}
          <strong className="text-ink">
            {shortDate(addDays(today, targetDay))}
          </strong>
        </span>
      </p>
      <ForecastField
        dots={dots}
        targetDay={targetDay}
        onTargetChange={setTargetDay}
        today={today}
        height={210}
      />
      <p className="text-caption text-muted">
        Each dot is one way the work can go. Drag the target.
      </p>
    </figure>
  )
}
