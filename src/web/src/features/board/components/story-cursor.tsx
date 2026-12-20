import { useLayoutEffect, useRef, type RefObject } from "react"

import type { StoryCursor as StoryCursorState } from "@/features/board/model/story"
import { cn } from "@/lib/utils"

const tones = {
  moss: "fill-moss bg-moss",
  prob: "fill-prob bg-prob",
  warn: "fill-warn bg-warn",
} as const

const travel = "transform 820ms cubic-bezier(0.45, 0, 0.2, 1)"

function anchorIn(scene: HTMLElement, name: string) {
  return scene.querySelector<HTMLElement>(
    name === "target" ? '[role="slider"]' : `[data-anchor="${name}"]`
  )
}

/** A teammate's pointer: it travels to what they reach for, and holds on while they drag. */
export function StoryCursor({
  scene,
  name,
  tone,
  cursor,
  layout,
}: {
  scene: RefObject<HTMLElement | null>
  name: string
  tone: keyof typeof tones
  cursor: StoryCursorState
  /** Changes when the scene resizes, so the cursor finds its anchor again. */
  layout: number
}) {
  const self = useRef<HTMLDivElement>(null)
  const lastAnchor = useRef<string | null>(null)

  useLayoutEffect(() => {
    const root = scene.current
    const pointer = self.current
    if (!root || !pointer) return

    const place = (isInstant: boolean) => {
      const anchor = cursor.at ? anchorIn(root, cursor.at) : null
      if (!anchor) return
      const box = anchor.getBoundingClientRect()
      const frame = root.getBoundingClientRect()
      // A scaled stage reports scaled boxes; the cursor moves in the stage's own units.
      const scale = frame.width / root.offsetWidth || 1
      const x = (box.left - frame.left + box.width / 2) / scale
      const y = (box.top - frame.top + box.height * 0.6) / scale
      pointer.style.transition = isInstant ? "none" : travel
      pointer.style.transform = `translate(${x}px, ${y}px)`
      pointer.dataset.side = x > root.offsetWidth * 0.55 ? "left" : "right"
    }

    if (cursor.at && lastAnchor.current === null) {
      pointer.style.transition = "none"
      pointer.style.transform = `translate(${root.offsetWidth + 24}px, ${root.offsetHeight * 0.8}px)`
      pointer.getBoundingClientRect()
    }
    lastAnchor.current = cursor.at

    if (!cursor.isPressed) {
      place(false)
      return
    }

    // While dragging, the cursor rides on its anchor as it moves.
    let frameId = requestAnimationFrame(function follow() {
      place(true)
      frameId = requestAnimationFrame(follow)
    })
    return () => cancelAnimationFrame(frameId)
  }, [scene, cursor.at, cursor.isPressed, layout])

  const firstName = name.split(" ")[0]

  return (
    <div
      ref={self}
      aria-hidden
      className={cn(
        "group/cursor pointer-events-none absolute top-0 left-0 z-30 transition-opacity duration-(--dur-state)",
        cursor.at ? "opacity-100" : "opacity-0"
      )}
    >
      <svg
        viewBox="0 0 20 22"
        className={cn(
          "size-5 -translate-x-[3px] -translate-y-[2px] drop-shadow-[0_2px_3px_#00000040] transition-transform duration-(--dur-press) ease-spring",
          tones[tone],
          cursor.isPressed && "scale-[0.82]"
        )}
      >
        <path
          d="M3 2.5 17 11l-6.2 1.4L7.6 18.6z"
          stroke="var(--surface)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          "absolute top-4 left-3.5 grid w-max max-w-[220px] gap-0.5 rounded-[10px] rounded-tl-[3px] px-2 py-1 text-caption leading-tight font-semibold whitespace-nowrap text-bg shadow-(--shadow-1) transition-[padding] duration-(--dur-state) ease-spring-soft group-data-[side=left]/cursor:right-1.5 group-data-[side=left]/cursor:left-auto group-data-[side=left]/cursor:rounded-tl-[10px] group-data-[side=left]/cursor:rounded-tr-[3px]",
          tones[tone],
          cursor.note && "px-2.5 py-1.5"
        )}
      >
        {firstName}
        {cursor.note ? (
          <span className="animate-fade-in font-normal whitespace-normal">
            {cursor.note}
          </span>
        ) : null}
      </span>
    </div>
  )
}
