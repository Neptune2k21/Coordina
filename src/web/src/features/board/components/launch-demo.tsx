import { useEffect, useRef, useState } from "react"

import { LaunchScene } from "@/features/board/components/launch-scene"
import {
  useOnScreen,
  usePrefersStillness,
} from "@/features/board/components/story-motion"
import { shortDate } from "@/features/board/model/board-format"
import { addDays, chanceBy } from "@/features/board/model/forecast-dots"
import {
  captions,
  curves,
  launchStory,
  restingFrame,
  showDay,
  storyLength,
  storyToday,
} from "@/features/board/model/launch-story"
import { percent } from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"

/** Replays the story while it is on screen, from the start each time it comes back. */
function useLoop(isPlaying: boolean) {
  const [frame, setFrame] = useState(launchStory.first)

  useEffect(() => {
    if (!isPlaying) return

    const timers = new Set<number>()
    const after = (delay: number, run: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        run()
      }, delay)
      timers.add(id)
    }
    const play = () => {
      setFrame(launchStory.first)
      for (const beat of launchStory.beats) {
        after(beat.at, () => setFrame(beat.to))
      }
      after(storyLength, play)
    }
    after(0, play)

    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [isPlaying])

  return frame
}

/**
 * The landing page's story, played with the product's own parts: a launch at
 * 41%, a date that cannot move, and two proposals that put it on track.
 */
export function LaunchDemo({ className }: { className?: string }) {
  const figure = useRef<HTMLElement>(null)
  const isStill = usePrefersStillness()
  const isSeen = useOnScreen(figure)
  const playing = useLoop(isSeen && !isStill)
  const frame = isStill ? restingFrame : playing

  return (
    <figure
      ref={figure}
      aria-label="Coordina at work on a trade show launch"
      className={cn("grid gap-4", className)}
    >
      <LaunchScene frame={frame} isStill={isStill} />
      <figcaption
        key={frame.caption}
        aria-hidden
        className={cn(
          "min-h-6 animate-fade-in text-center text-body text-ink-2 transition-opacity duration-700",
          frame.isFading && "opacity-0"
        )}
      >
        {captions[frame.caption]}
      </figcaption>
      <p className="sr-only">
        A team has booked a trade show booth for{" "}
        {shortDate(addDays(storyToday, showDay))}, and Coordina gives the launch
        a {percent(chanceBy(curves.before, showDay))}% chance. Moving the date
        is not an option, so Coordina proposes taking out the offline mode,
        which brings the chance to {percent(chanceBy(curves.cut, showDay))}%,
        then giving push notifications to Jun, which brings it to{" "}
        {percent(chanceBy(curves.staffed, showDay))}%.
      </p>
    </figure>
  )
}
