import { ChartLine } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef } from "react"

import { Logo } from "@/components/brand/logo"
import { ChanceFigure } from "@/features/board/components/film-parts"
import { ForecastField } from "@/features/board/components/forecast-field"
import { MilestoneStatusTagFor } from "@/features/board/components/milestone-glance"
import { StoryCursor } from "@/features/board/components/story-cursor"
import { useLayoutChanges } from "@/features/board/components/story-motion"
import { formatRatio } from "@/features/board/model/calibration"
import {
  learnedFrom,
  learnedSizes,
  nextCurve,
  nextTargetDay,
  nextToday,
  type LearnsFrame,
} from "@/features/board/model/film-story"
import { chanceBy, forecastDots } from "@/features/board/model/forecast-dots"
import { cast } from "@/features/board/model/launch-story"
import { easeOut } from "@/lib/motion"
import { cn } from "@/lib/utils"

const order = ["shipped", "learned", "next", "end"] as const
const burst = Array.from({ length: 36 }, (_, index) => index)

/** The launch ships, the forecast learns the team's pace, and the next one starts truer. */
export function LearnsScene({
  frame,
  isStill,
}: {
  frame: LearnsFrame
  isStill: boolean
}) {
  const scene = useRef<HTMLDivElement>(null)
  const layout = useLayoutChanges(scene)
  const step = order.indexOf(frame.phase)
  const dots = useMemo(() => forecastDots(nextCurve), [])

  return (
    <div ref={scene} className="relative h-full overflow-hidden">
      <div
        className={cn(
          "absolute top-1/2 left-1/2 w-[460px] transition-[translate,scale,opacity] duration-(--dur-move) ease-spring-soft",
          step === 0 && "-translate-x-1/2 -translate-y-1/2",
          step === 1 &&
            "-translate-x-[calc(100%+12px)] -translate-y-1/2 scale-90",
          step >= 2 && "-translate-x-[150%] -translate-y-1/2 scale-75 opacity-0"
        )}
      >
        {isStill ? null : <DotBurst />}
        <div className="relative grid gap-3 rounded-xl p-7 glass">
          <div className="flex items-center justify-between">
            <span className="text-label text-muted">Milestone</span>
            <MilestoneStatusTagFor status="COMPLETED" />
          </div>
          <span className="font-display text-title-2">Trade show launch</span>
          <span className="font-display text-[52px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap text-moss">
            Shipped Mar 14
          </span>
          <span className="font-mono text-data text-muted">
            target Mar 15 · one day early
          </span>
        </div>
      </div>

      <div
        className={cn(
          "absolute top-1/2 w-[420px] -translate-y-1/2 transition-[left,opacity,translate] duration-(--dur-move) ease-spring-soft",
          step === 0 && "left-[60%] translate-x-10 opacity-0",
          step === 1 && "left-[calc(50%+12px)]",
          step === 2 && "left-16",
          step === 3 && "left-16 -translate-x-10 opacity-0"
        )}
      >
        <div className="grid gap-4 rounded-xl p-7 glass">
          <p className="flex items-center gap-2 text-label text-ink-2">
            <ChartLine className="size-4" />
            Learned from {learnedFrom} cards: cards take 1.2× their size.
          </p>
          <ul className="grid gap-3">
            {learnedSizes.map((row, index) => (
              <li
                key={row.size}
                className="grid grid-cols-[64px_1fr_48px] items-center gap-3"
              >
                <span className="text-label text-ink-2">Size {row.size}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-tray">
                  <span
                    className="block h-full origin-left rounded-full bg-moss transition-transform duration-[900ms] ease-spring-soft"
                    style={{
                      transform: `scaleX(${index < frame.rows ? row.ratio / 1.6 : 0})`,
                    }}
                  />
                </span>
                <span className="text-right font-mono text-data text-ink">
                  {formatRatio(row.ratio)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-caption text-muted">
            8 cards in 10 of size L take 1.2× to 1.7× their size.
          </p>
        </div>
      </div>

      <div
        className={cn(
          "absolute top-1/2 right-16 grid w-[520px] -translate-y-1/2 gap-3 rounded-xl p-6 glass transition-[translate,opacity] duration-(--dur-move) ease-spring-soft",
          step === 2 ? "opacity-100" : "translate-x-16 opacity-0"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="grid gap-0.5">
            <span className="text-label text-muted">Next milestone</span>
            <span className="font-display text-title-3">Public beta</span>
          </span>
          <span data-anchor="beta-status">
            <MilestoneStatusTagFor status="ON_TRACK" />
          </span>
        </div>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <ChanceFigure
            share={step >= 2 ? chanceBy(nextCurve, nextTargetDay) : null}
          />
          <span className="text-body-lg text-ink-2">
            chance to ship by <strong className="text-ink">Apr 30</strong>
          </span>
        </p>
        <ForecastField
          dots={dots}
          targetDay={nextTargetDay}
          onTargetChange={() => undefined}
          today={nextToday}
          height={180}
        />
      </div>

      {step === 3 ? (
        <div className="absolute inset-0 grid animate-fade-in place-content-center justify-items-center gap-6 text-center">
          <Logo size={64} wordmark={false} />
          <p className="max-w-[760px] animate-rise font-display text-[64px] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
            See when the work will really be done.
          </p>
        </div>
      ) : null}

      {isStill ? null : (
        <StoryCursor
          scene={scene}
          name={cast.nadia.name}
          tone={cast.nadia.tone}
          cursor={frame.cursors.nadia}
          layout={layout}
        />
      )}
    </div>
  )
}

/** Possible futures leaving the shipped card: each dot flies out and fades. */
function DotBurst() {
  const field = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const dots = field.current?.querySelectorAll<HTMLElement>("i") ?? []
    const animations = [...dots].map((dot, index) => {
      const angle = (index / dots.length) * Math.PI * 2
      const reach = 220 + (index % 4) * 55
      return dot.animate(
        [
          { transform: "translate(0, 0) scale(0.4)", opacity: 0 },
          { opacity: 1, offset: 0.15 },
          {
            transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach * 0.62}px) scale(1)`,
            opacity: 0,
          },
        ],
        {
          duration: 1500,
          // After the title card has cleared.
          delay: 1400 + (index % 6) * 40,
          easing: easeOut,
          fill: "both",
        }
      )
    })
    return () => animations.forEach((animation) => animation.cancel())
  }, [])

  return (
    <div ref={field} aria-hidden className="absolute top-1/2 left-1/2">
      {burst.map((index) => (
        <i
          key={index}
          className={cn(
            "absolute -mt-[5px] -ml-[5px] size-[10px] rounded-full",
            index % 3 === 0 ? "bg-prob" : "bg-moss"
          )}
        />
      ))}
    </div>
  )
}
