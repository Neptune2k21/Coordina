import { Scissors, UsersThree } from "@phosphor-icons/react"
import { useMemo, useRef } from "react"

import { Logo } from "@/components/brand/logo"
import { AvatarStack } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ForecastField } from "@/features/board/components/forecast-field"
import {
  ChanceShift,
  MilestoneStatusTagFor,
} from "@/features/board/components/milestone-glance"
import { StoryCursor } from "@/features/board/components/story-cursor"
import {
  useLayoutChanges,
  useTweened,
} from "@/features/board/components/story-motion"
import { shortDate } from "@/features/board/model/board-format"
import {
  addDays,
  chanceBy,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import {
  cast,
  curves,
  lastStoryDay,
  showDay,
  storyToday,
  type Plan,
  type StoryFrame,
} from "@/features/board/model/launch-story"
import { isOnTrack, percent } from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"

const team = Object.values(cast)
export const milestoneTitle = "Trade show launch"

function dayOf(plan: Plan, share: number) {
  const knot = curves[plan].find((point) => point.share >= share)
  return shortDate(addDays(storyToday, Math.ceil(knot?.day ?? 0)))
}

/** The call, as one frame: the launch's forecast, the proposals, and the hands reaching for them. */
export function LaunchScene({
  frame,
  isStill,
  className,
}: {
  frame: StoryFrame
  isStill: boolean
  className?: string
}) {
  const scene = useRef<HTMLDivElement>(null)
  const layout = useLayoutChanges(scene)
  const curve = curves[frame.plan]
  const dots = useMemo(() => forecastDots(curve), [curve])
  const share = chanceBy(curve, frame.targetDay)
  const shown = useTweened(share)
  const isGood = isOnTrack(share)
  const pressed = Object.values(frame.cursors)
    .filter((cursor) => cursor.isPressed)
    .map((cursor) => cursor.at)

  return (
    <div ref={scene} className={cn("relative", className)} aria-hidden inert>
      <div
        className={cn(
          "grid overflow-hidden rounded-xl glass transition-opacity duration-700 ease-out",
          frame.isFading && "opacity-0"
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <span className="flex min-w-0 items-center gap-2 text-label text-ink-2">
            <Logo size={18} wordmark={false} />
            <span className="truncate">
              Volta <span className="text-muted">/</span> {milestoneTitle}
            </span>
          </span>
          <AvatarStack people={team} size="sm" />
        </div>

        <div className="relative grid gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="grid gap-0.5">
              <span className="text-label text-muted">Milestone</span>
              <span className="font-display text-title-3">
                {milestoneTitle}
              </span>
            </span>
            <span data-anchor="status">
              <MilestoneStatusTagFor status={isGood ? "ON_TRACK" : "AT_RISK"} />
            </span>
          </div>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className={cn(
                "font-display text-figure leading-none tabular-nums transition-colors duration-(--dur-move)",
                isGood ? "text-moss" : "text-prob"
              )}
            >
              {percent(shown)}
              <span className="text-title-1">%</span>
            </span>
            <span className="text-body-lg text-ink-2">
              chance to ship by{" "}
              <strong className="text-ink">
                {shortDate(addDays(storyToday, frame.targetDay))}
              </strong>
            </span>
          </p>
          <ForecastField
            dots={dots}
            targetDay={frame.targetDay}
            onTargetChange={() => undefined}
            today={storyToday}
            lastDay={lastStoryDay}
            height={190}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              data-anchor="cut"
              className={cn(pressed.includes("cut") && "scale-96")}
            >
              <Scissors />
              What to cut
            </Button>
            <Button
              variant="secondary"
              size="sm"
              data-anchor="share"
              className={cn(pressed.includes("share") && "scale-96")}
            >
              <UsersThree />
              Share the work
            </Button>
          </div>

          {frame.panel ? (
            <ProposalPanel
              key={frame.panel}
              kind={frame.panel}
              isReady={frame.isPanelReady}
              pressed={pressed}
            />
          ) : null}
        </div>
      </div>

      {isStill ? null : (
        <>
          <StoryCursor
            scene={scene}
            name={cast.nadia.name}
            tone={cast.nadia.tone}
            cursor={frame.cursors.nadia}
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

function ProposalPanel({
  kind,
  isReady,
  pressed,
}: {
  kind: NonNullable<StoryFrame["panel"]>
  isReady: boolean
  pressed: Array<string | null>
}) {
  const isScope = kind === "scope"
  const action = isScope ? "take-out" : "apply"

  return (
    <div className="absolute inset-x-3 bottom-3 z-20 grid animate-pop gap-3 rounded-lg border border-line bg-surface p-4 elevation-lift sm:left-auto sm:w-[340px]">
      <p className="text-body-strong">
        {isScope
          ? `Cut the scope of ${milestoneTitle}`
          : `Share the work on ${milestoneTitle}`}
      </p>
      {!isReady ? (
        <p className="animate-pulse text-body text-muted">
          {isScope ? "Looking for what to cut…" : "Looking for a better plan…"}
        </p>
      ) : (
        <div className="grid animate-fade-in gap-3">
          {isScope ? (
            <ChanceShift
              before={chanceBy(curves.before, showDay)}
              after={chanceBy(curves.cut, showDay)}
              detail={`likely ${dayOf("cut", 0.5)} · safe bet ${dayOf("cut", 0.85)}`}
            />
          ) : (
            <ChanceShift
              before={chanceBy(curves.cut, showDay)}
              after={chanceBy(curves.staffed, showDay)}
              detail={`safe bet ${dayOf("cut", 0.85)} → ${dayOf("staffed", 0.85)}`}
            />
          )}
          <ul className="grid gap-1">
            {(isScope ? scopeChoices : staffingChoices).map((choice) => (
              <li
                key={choice.title}
                className={cn(
                  "flex items-start gap-3 rounded-sm px-2.5 py-2",
                  choice.isChosen && "bg-surface-2"
                )}
              >
                <Checkbox
                  checked={choice.isChosen}
                  onCheckedChange={() => undefined}
                  className="mt-px"
                />
                <span className="grid">
                  <span className="text-body-strong">{choice.title}</span>
                  {choice.detail ? (
                    <span className="text-caption text-muted">
                      {choice.detail}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          <Button
            variant="primary"
            size="sm"
            data-anchor={action}
            className={cn(
              "justify-self-end",
              pressed.includes(action) && "scale-96"
            )}
          >
            {isScope ? "Take out 1 card" : "Apply 1 change"}
          </Button>
        </div>
      )}
    </div>
  )
}

const scopeChoices = [
  {
    title: "Offline mode",
    detail: "Also removes Sync conflicts",
    isChosen: true,
  },
  { title: "CSV export", detail: null, isChosen: false },
]

const staffingChoices = [
  {
    title: "Give Push notifications to Jun",
    detail: `Jun can start it ${shortDate(addDays(storyToday, 7))} instead of ${shortDate(addDays(storyToday, 13))} · has done #mobile cards`,
    isChosen: true,
  },
]
