import { useMemo, useRef } from "react"

import {
  ChanceFigure,
  FilmCard,
  FilmColumn,
  FilmWindow,
} from "@/features/board/components/film-parts"
import { ForecastField } from "@/features/board/components/forecast-field"
import { MilestoneStatusTagFor } from "@/features/board/components/milestone-glance"
import { StoryCursor } from "@/features/board/components/story-cursor"
import { useLayoutChanges } from "@/features/board/components/story-motion"
import {
  writeCurve,
  writtenCards,
  writtenLinks,
  type WriteFrame,
} from "@/features/board/model/film-story"
import { chanceBy, forecastDots } from "@/features/board/model/forecast-dots"
import {
  cast,
  lastStoryDay,
  showDay,
  storyToday,
} from "@/features/board/model/launch-story"
import { isOnTrack } from "@/features/board/model/milestones"

/** Sam writes the cards; the forecast beside the board reshapes with each one. */
export function WriteScene({
  frame,
  isStill,
}: {
  frame: WriteFrame
  isStill: boolean
}) {
  const scene = useRef<HTMLDivElement>(null)
  const layout = useLayoutChanges(scene)
  const curve = writeCurve(frame)
  const dots = useMemo(
    () => (frame.cards === 0 ? [] : forecastDots(curve)),
    [curve, frame.cards]
  )
  const share = frame.cards === 0 ? null : chanceBy(curve, showDay)
  const links = writtenLinks.slice(0, frame.links)
  const waitingOn = (index: number) => {
    const link = links.find((candidate) => candidate.card === index)
    return link ? writtenCards[link.waitsOn].title : null
  }

  return (
    <div ref={scene} className="relative flex h-full items-center gap-6 px-12">
      <FilmWindow
        trail="Trade show launch · Board"
        className="h-[580px] w-[620px]"
      >
        <div className="grid grid-cols-[300px_1fr] items-start gap-3 p-4">
          <FilmColumn title="To do" count={frame.cards}>
            {writtenCards.slice(0, frame.cards).map((card, index) => (
              <FilmCard
                key={card.title}
                title={card.title}
                size={card.size}
                owner={card.owner}
                waitsOn={waitingOn(index)}
                anchor={`card-${index}`}
                className="animate-pop"
              />
            ))}
            {frame.cards < writtenCards.length || frame.draft ? (
              <div
                data-anchor="composer"
                className="flex h-10 items-center rounded-md border border-line bg-surface px-3 text-body elevation-1"
              >
                {frame.draft ? (
                  <span>{frame.draft}</span>
                ) : (
                  <span className="text-muted">Card title</span>
                )}
                <i className="ml-px h-5 w-[1.5px] animate-pulse bg-moss" />
              </div>
            ) : null}
          </FilmColumn>
          <FilmColumn title="Doing" count={1}>
            <FilmCard title="Landing copy" size="M" owner="nadia" />
          </FilmColumn>
        </div>
      </FilmWindow>

      <div className="grid h-[580px] flex-1 content-start gap-4 rounded-xl p-6 glass">
        <div className="flex items-start justify-between gap-3">
          <span className="grid gap-0.5">
            <span className="text-label text-muted">Milestone</span>
            <span className="font-display text-title-3">Trade show launch</span>
          </span>
          {share === null ? null : (
            <MilestoneStatusTagFor
              status={isOnTrack(share) ? "ON_TRACK" : "AT_RISK"}
            />
          )}
        </div>
        <ChanceFigure share={share} />
        <p className="-mt-2 text-body text-ink-2">
          {share === null
            ? "Size the cards of this milestone to see when it will be done."
            : "chance to ship by Mar 15"}
        </p>
        <ForecastField
          dots={dots}
          targetDay={showDay}
          onTargetChange={() => undefined}
          today={storyToday}
          lastDay={lastStoryDay}
          height={210}
        />
        <p className="font-mono text-data text-muted">
          {frame.cards} {frame.cards === 1 ? "card" : "cards"} · {frame.links}{" "}
          waiting
        </p>
      </div>

      {isStill ? null : (
        <StoryCursor
          scene={scene}
          name={cast.sam.name}
          tone={cast.sam.tone}
          cursor={frame.cursors.sam}
          layout={layout}
        />
      )}
    </div>
  )
}
