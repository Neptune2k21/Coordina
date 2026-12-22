import { useLayoutEffect, useRef, type RefObject } from "react"

import { easeOut, prefersStill, springSoft } from "@/lib/motion"

/**
 * Moves a list's rows to their new place when it changes, instead of jumping
 * there: rows that stay slide, new ones settle in, and the list grows or
 * shrinks with them. Each row carries a `data-key`.
 */
export function useListMotion(list: RefObject<HTMLElement | null>) {
  const before = useRef<{ tops: Map<string, number>; height: number }>(null)

  useLayoutEffect(() => {
    const element = list.current
    if (!element) {
      before.current = null
      return
    }
    const rows = [...element.children].filter(
      (row): row is HTMLElement => row instanceof HTMLElement
    )
    const tops = new Map(
      rows.map((row) => [row.dataset.key ?? "", row.offsetTop])
    )
    const previous = before.current
    const height = element.offsetHeight
    before.current = { tops, height }

    const isSame =
      previous?.tops.size === tops.size &&
      [...tops].every(([key, top]) => previous.tops.get(key) === top)
    if (!previous || isSame || !("animate" in element) || prefersStill()) return

    for (const row of rows) {
      const key = row.dataset.key ?? ""
      const from = previous.tops.get(key)
      const to = tops.get(key) ?? 0
      if (from === undefined)
        row.animate(
          [
            { opacity: 0, transform: "scale(0.97)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 260, easing: springSoft }
        )
      else if (from !== to)
        row.animate(
          [{ transform: `translateY(${from - to}px)` }, { transform: "none" }],
          { duration: 420, easing: springSoft }
        )
    }
    if (previous.height !== height)
      element.animate(
        [
          { height: `${previous.height}px`, overflow: "clip" },
          { height: `${height}px`, overflow: "clip" },
        ],
        { duration: 320, easing: easeOut }
      )
  })
}
