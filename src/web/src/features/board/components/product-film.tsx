import { Pause, Play } from "@phosphor-icons/react"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { DoubtScene } from "@/features/board/components/film-doubt"
import { LearnsScene } from "@/features/board/components/film-learns"
import { MovesScene } from "@/features/board/components/film-moves"
import { WriteScene } from "@/features/board/components/film-write"
import { LaunchScene } from "@/features/board/components/launch-scene"
import {
  useOnScreen,
  usePrefersStillness,
} from "@/features/board/components/story-motion"
import {
  callStory,
  chapters,
  doubtCaptions,
  doubtStory,
  learnsCaptions,
  learnsStory,
  movesCaptions,
  movesStory,
  titleCard,
  writeCaptions,
  writeStory,
} from "@/features/board/model/film-story"
import { captions as callCaptions } from "@/features/board/model/launch-story"
import { beatsPlayed, frameAt, type Story } from "@/features/board/model/story"
import { cn } from "@/lib/utils"

const stage = { width: 1120, height: 640 }

type Reel = {
  length: number
  played: (time: number) => number
  render: (time: number, isStill: boolean) => ReactNode
  caption: (time: number) => string
}

/** A chapter on the film's clock: its title card first, then its scene. */
function reel<F extends { caption: number }>(
  scene: Story<F>,
  captions: readonly string[],
  Scene: (props: { frame: F; isStill: boolean }) => ReactNode
): Reel {
  const sceneTime = (time: number) => Math.max(0, time - titleCard.hold)

  return {
    length: titleCard.hold + scene.length,
    played: (time) => beatsPlayed(scene, sceneTime(time)),
    render: (time, isStill) => (
      <Scene frame={frameAt(scene, sceneTime(time))} isStill={isStill} />
    ),
    caption: (time) => captions[frameAt(scene, sceneTime(time)).caption] ?? "",
  }
}

const reels = [
  reel(doubtStory, doubtCaptions, DoubtScene),
  reel(writeStory, writeCaptions, WriteScene),
  reel(movesStory, movesCaptions, MovesScene),
  reel(callStory, callCaptions, ({ frame, isStill }) => (
    <div className="grid h-full place-items-center">
      <LaunchScene frame={frame} isStill={isStill} className="w-[780px]" />
    </div>
  )),
  reel(learnsStory, learnsCaptions, LearnsScene),
]

type Phase = "cover" | "title" | "clear" | "scene"

function phaseAt(time: number): Phase {
  if (time < titleCard.cover) return "cover"
  if (time < titleCard.hold) return "title"
  if (time < titleCard.clear) return "clear"
  return "scene"
}

/** Keeps the 1120 × 640 stage whole at any width, like a video. */
function useStageScale(frame: React.RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const root = frame.current
    if (!root) return
    const fit = () => setScale(root.clientWidth / stage.width)
    fit()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(fit)
    observer.observe(root)
    return () => observer.disconnect()
  }, [frame])

  return scale
}

/**
 * The product film: one launch in five chapters, played with the product's own
 * parts. It plays while on screen, and any chapter can be picked.
 */
export function ProductFilm({ className }: { className?: string }) {
  const frame = useRef<HTMLDivElement>(null)
  const fills = useRef<Array<HTMLSpanElement | null>>([])
  const scale = useStageScale(frame)
  const isStill = usePrefersStillness()
  const isSeen = useOnScreen(frame, 0.35)
  const [isPaused, setIsPaused] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)
  // The film rests on its first title card until it plays.
  const [position, setPosition] = useState({
    chapter: 0,
    time: titleCard.cover,
  })
  const clock = useRef({
    chapter: 0,
    time: titleCard.cover,
    origin: 0,
    key: "",
  })
  const isPlaying = isSeen && !isPaused && !isStill

  useEffect(() => {
    if (!isPlaying) return

    const state = clock.current
    state.origin = performance.now() - state.time
    let frameId = requestAnimationFrame(function tick(now) {
      let time = now - state.origin
      if (time >= reels[state.chapter].length) {
        state.origin += reels[state.chapter].length
        state.chapter = (state.chapter + 1) % reels.length
        time = now - state.origin
        setHasPlayed(true)
      }
      state.time = time

      const fill = fills.current[state.chapter]
      if (fill) {
        fill.style.transform = `scaleX(${Math.min(1, time / reels[state.chapter].length)})`
      }

      const key = `${state.chapter}:${phaseAt(time)}:${reels[state.chapter].played(time)}`
      if (key !== state.key) {
        state.key = key
        setPosition({ chapter: state.chapter, time })
      }
      frameId = requestAnimationFrame(tick)
    })

    return () => cancelAnimationFrame(frameId)
  }, [isPlaying])

  const seek = (chapter: number) => {
    const time = isStill ? reels[chapter].length : 0
    Object.assign(clock.current, {
      chapter,
      time,
      origin: performance.now() - time,
      key: "",
    })
    setPosition({ chapter, time })
    setHasPlayed(true)
    setIsPaused(false)
  }

  const current = reels[position.chapter]
  const time = isStill ? current.length : position.time
  const phase = isStill ? "scene" : phaseAt(time)
  const previous = (position.chapter + reels.length - 1) % reels.length
  const shown =
    phase === "cover"
      ? hasPlayed
        ? reels[previous].render(reels[previous].length, isStill)
        : null
      : current.render(time, isStill)
  const chapter = chapters[position.chapter]

  return (
    <figure
      aria-label="Coordina, from a launch in doubt to a date the team can promise"
      className={cn("grid gap-5", className)}
    >
      <div
        ref={frame}
        className="relative overflow-hidden rounded-2xl border border-line shadow-(--shadow-2) ambient"
        style={{ height: stage.height * scale }}
      >
        <div
          aria-hidden
          inert
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: stage.width,
            height: stage.height,
            transform: `scale(${scale})`,
          }}
        >
          <div
            key={phase === "cover" ? `out-${previous}` : position.chapter}
            className="h-full"
          >
            {shown}
          </div>
          {isStill ? null : (
            <DotIris
              phase={phase}
              number={position.chapter + 1}
              title={chapter.title}
              line={chapter.line}
            />
          )}
        </div>
      </div>

      <div className="grid gap-4">
        <p
          key={`${position.chapter}-${current.caption(time)}`}
          aria-hidden
          className="min-h-6 animate-fade-in text-center text-body-lg text-ink-2"
        >
          {phase === "scene" || phase === "clear" ? current.caption(time) : ""}
        </p>
        <div className="flex items-center gap-3">
          {isStill ? null : (
            <button
              type="button"
              onClick={() => setIsPaused((paused) => !paused)}
              aria-label={isPaused ? "Play the film" : "Pause the film"}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-bg outline-none focus-visible:shadow-(--focus-ring)"
            >
              {isPaused ? (
                <Play weight="fill" className="size-4" />
              ) : (
                <Pause weight="fill" className="size-4" />
              )}
            </button>
          )}
          <ol className="grid flex-1 grid-cols-5 gap-2">
            {chapters.map((entry, index) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => seek(index)}
                  aria-current={index === position.chapter ? "step" : undefined}
                  className="group/chapter grid w-full gap-2 rounded-sm pt-1 text-left outline-none focus-visible:shadow-(--focus-ring)"
                >
                  <span className="h-[3px] overflow-hidden rounded-full bg-line">
                    <span
                      ref={(element) => {
                        fills.current[index] = element
                      }}
                      className="block h-full origin-left rounded-full bg-ink"
                      style={
                        index === position.chapter && !isStill
                          ? undefined
                          : {
                              transform: `scaleX(${index < position.chapter || (isStill && index === position.chapter) ? 1 : 0})`,
                            }
                      }
                    />
                  </span>
                  <span
                    className={cn(
                      "flex items-baseline gap-1.5 text-caption transition-colors duration-(--dur-state) max-sm:[&>b]:hidden",
                      index === position.chapter
                        ? "text-ink"
                        : "text-muted group-hover/chapter:text-ink-2"
                    )}
                  >
                    <span className="font-mono text-data-sm">0{index + 1}</span>
                    <b className="font-semibold">{entry.title}</b>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <figcaption className="sr-only">
        A team has booked a trade show for March 15. Everyone says the launch
        should be ready; Coordina gives it 41%. The team writes its cards with
        rough sizes and what waits on what, and the forecast follows every
        change. When the date can't move, Coordina proposes taking out the
        offline mode and giving push notifications to Jun: the launch reaches
        91% and ships a day early. Coordina then learns the team's real pace, so
        the next milestone starts at 88%.
      </figcaption>
    </figure>
  )
}

const columns = 14
const rows = 8
const cell = stage.width / columns

/** A few possible futures sprinkled around the title card, away from its text. */
const futures = [
  [1, 1, "bg-moss"],
  [3, 0, "bg-prob"],
  [6, 1, "bg-moss"],
  [10, 0, "bg-moss"],
  [12, 1, "bg-prob"],
  [0, 4, "bg-moss"],
  [13, 3, "bg-moss"],
  [12, 5, "bg-prob"],
  [1, 6, "bg-prob"],
  [4, 7, "bg-moss"],
  [8, 6, "bg-moss"],
  [11, 7, "bg-moss"],
] as const

/** The film's cut: dots grow over the stage, the chapter's title shows, and they clear. */
function DotIris({
  phase,
  number,
  title,
  line,
}: {
  phase: Phase
  number: number
  title: string
  line: string
}) {
  const isCovering = phase === "cover" || phase === "title"

  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: columns * rows }, (_, index) => {
        const column = index % columns
        const row = Math.floor(index / columns)
        return (
          <i
            key={index}
            className="absolute rounded-full bg-ink transition-transform duration-[460ms] ease-[cubic-bezier(0.7,0,0.25,1)]"
            style={{
              left: column * cell + cell / 2 - cell * 0.78,
              top: row * cell + cell / 2 - cell * 0.78,
              width: cell * 1.56,
              height: cell * 1.56,
              transform: `scale(${isCovering ? 1 : 0})`,
              transitionDelay: `${(column + row * 0.6) * 18}ms`,
            }}
          />
        )
      })}
      {futures.map(([column, row, tone], index) => (
        <i
          key={index}
          className={cn(
            "absolute size-3.5 rounded-full transition-[scale,opacity] duration-(--dur-move) ease-spring",
            tone,
            phase === "title" ? "scale-100 opacity-100" : "scale-0 opacity-0"
          )}
          style={{
            left: column * cell + cell / 2 - 7,
            top: row * cell + cell / 2 - 7,
            transitionDelay:
              phase === "title" ? `${120 + index * 25}ms` : "0ms",
          }}
        />
      ))}
      <div
        className={cn(
          "absolute inset-0 z-20 grid place-content-center justify-items-center gap-4 text-center text-bg transition-opacity duration-300",
          phase === "title" ? "opacity-100 delay-150" : "opacity-0"
        )}
      >
        <span className="font-mono text-data tracking-[0.2em] opacity-70">
          0{number} / 05
        </span>
        <span className="font-display text-[88px] leading-none font-bold tracking-[-0.04em]">
          {title}
        </span>
        <span className="text-title-3 font-normal opacity-75">{line}</span>
      </div>
    </div>
  )
}
