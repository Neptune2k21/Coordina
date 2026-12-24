import { useLayoutEffect, useRef } from "react"

/**
 * The highlight behind a menu's current line. It slides from one line to the
 * next instead of blinking between them. The menu is `relative`, its lines
 * too, and the current one has `aria-selected`; `at` changes with it.
 */
export function Glider({ at }: { at: string }) {
  const glider = useRef<HTMLSpanElement>(null)
  const isPlaced = useRef(false)

  useLayoutEffect(() => {
    const mark = glider.current
    const menu = mark?.parentElement
    if (!mark || !menu) return undefined

    const place = (isMoving: boolean) => {
      const line = menu.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!line) {
        mark.style.opacity = "0"
        isPlaced.current = false
        return
      }
      mark.style.transitionProperty = isMoving
        ? "transform, width, height, opacity"
        : "none"
      mark.style.opacity = "1"
      mark.style.width = `${line.offsetWidth}px`
      mark.style.height = `${line.offsetHeight}px`
      mark.style.transform = `translate(${line.offsetLeft}px, ${line.offsetTop}px)`
      isPlaced.current = true
    }

    // The first line is where it starts, not somewhere it travels to.
    place(isPlaced.current)
    if (typeof ResizeObserver === "undefined") return undefined

    // Lines that wrap differently in a resized window move under it. The
    // observer also calls once at the start, when nothing has changed yet.
    let width = menu.clientWidth
    const observer = new ResizeObserver(() => {
      if (menu.clientWidth === width) return
      width = menu.clientWidth
      place(false)
    })
    observer.observe(menu)
    return () => observer.disconnect()
  }, [at])

  return (
    <span
      ref={glider}
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 rounded-sm bg-tray opacity-0 duration-(--dur-state) ease-spring-soft"
    />
  )
}
