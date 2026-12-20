import { useMemo } from "react"

import { Avatar } from "@/components/ui/avatar"
import { ChanceFigure } from "@/features/board/components/film-parts"
import { ForecastField } from "@/features/board/components/forecast-field"
import { MilestoneStatusTagFor } from "@/features/board/components/milestone-glance"
import { shortDate } from "@/features/board/model/board-format"
import { doubtLines, type DoubtFrame } from "@/features/board/model/film-story"
import {
  addDays,
  chanceBy,
  dotsPerForecast,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import {
  cast,
  curves,
  lastStoryDay,
  showDay,
  storyToday,
} from "@/features/board/model/launch-story"
import { cn } from "@/lib/utils"

const certain = Array.from({ length: dotsPerForecast }, () => showDay)

/** Everyone says "should be", then every possible future spills past the date. */
export function DoubtScene({ frame }: { frame: DoubtFrame; isStill: boolean }) {
  const spread = useMemo(() => forecastDots(curves.before), [])

  return (
    <div className="relative h-full">
      <div className="absolute inset-y-0 left-16 flex items-center">
        <div
          className={cn(
            "grid w-[440px] gap-4 rounded-xl p-6 glass transition-[translate,scale,opacity] duration-(--dur-move) ease-spring-soft",
            frame.isAnswered && "-translate-x-6 scale-[0.94] opacity-55",
            frame.isVerdict && "pointer-events-none -translate-x-16 opacity-0"
          )}
        >
          <p className="flex items-center justify-between text-label text-muted">
            <span>Weekly sync · Volta</span>
            <span className="font-mono text-data-sm">Mon 9:30</span>
          </p>
          <ul className="grid gap-3.5">
            {doubtLines.slice(0, frame.said).map((line) => (
              <li
                key={line.who}
                className="flex animate-rise items-start gap-3"
              >
                <Avatar name={cast[line.who].name} tone={cast[line.who].tone} />
                <span className="grid gap-0.5">
                  <span className="text-label text-ink-2">
                    {cast[line.who].name.split(" ")[0]}
                  </span>
                  <span className="rounded-[14px] rounded-tl-[4px] bg-surface px-3.5 py-2 text-body-lg elevation-1">
                    {line.text}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {frame.isVerdict ? (
        <p className="absolute top-[38%] left-16 w-[440px] animate-rise font-display text-[64px] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
          “Should be” is not a date.
        </p>
      ) : null}

      <div className="absolute inset-y-0 right-16 flex items-center">
        <div
          className={cn(
            "grid w-[500px] gap-4 rounded-xl p-6 glass transition-[translate,opacity] duration-(--dur-move) ease-spring-soft",
            frame.isAnswered ? "opacity-100" : "translate-y-10 opacity-0"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <span className="grid gap-0.5">
              <span className="text-label text-muted">Milestone</span>
              <span className="font-display text-title-3">
                Trade show launch
              </span>
            </span>
            {frame.isSpread ? <MilestoneStatusTagFor status="AT_RISK" /> : null}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <ChanceFigure
              share={frame.isSpread ? chanceBy(curves.before, showDay) : null}
            />
            <span className="text-body-lg text-ink-2">
              chance to ship by{" "}
              <strong className="text-ink">
                {shortDate(addDays(storyToday, showDay))}
              </strong>
            </span>
          </p>
          <ForecastField
            dots={frame.isSpread ? spread : certain}
            targetDay={showDay}
            onTargetChange={() => undefined}
            today={storyToday}
            lastDay={lastStoryDay}
            height={210}
          />
        </div>
      </div>
    </div>
  )
}
