import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import type { RefObject } from "react"

const reducedMotion = "(prefers-reduced-motion: reduce)"

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia?.(reducedMotion)
  query?.addEventListener("change", onChange)
  return () => query?.removeEventListener("change", onChange)
}

function prefersStillness() {
  return window.matchMedia?.(reducedMotion).matches ?? false
}

/** True when the visitor asked their system for less motion. */
export function usePrefersStillness() {
  return useSyncExternalStore(subscribeToMotion, prefersStillness)
}

/** True while `element` is on screen and the tab is in front. */
export function useOnScreen(
  element: RefObject<HTMLElement | null>,
  threshold = 0
) {
  const [isSeen, setIsSeen] = useState(
    typeof IntersectionObserver === "undefined"
  )

  useEffect(() => {
    const root = element.current
    if (!root || typeof IntersectionObserver === "undefined") return

    let isOnScreen = false
    const update = () => setIsSeen(isOnScreen && !document.hidden)
    const observer = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting
        update()
      },
      { threshold }
    )
    observer.observe(root)
    document.addEventListener("visibilitychange", update)

    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [element, threshold])

  return isSeen
}

/** Counts towards a new value instead of jumping to it. */
export function useTweened(value: number, duration = 650) {
  const [shown, setShown] = useState(value)
  const current = useRef(value)

  useEffect(() => {
    const origin = current.current
    const start = performance.now()
    let frameId = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, (now - start) / duration)
      current.current = origin + (value - origin) * (1 - (1 - progress) ** 3)
      setShown(current.current)
      if (progress < 1) frameId = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frameId)
  }, [value, duration])

  return shown
}

/** Changes whenever `element` is resized, so measured positions can be taken again. */
export function useLayoutChanges(element: RefObject<HTMLElement | null>) {
  const [layout, setLayout] = useState(0)

  useEffect(() => {
    const root = element.current
    if (!root || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => setLayout((count) => count + 1))
    observer.observe(root)
    return () => observer.disconnect()
  }, [element])

  return layout
}
