import { useEffect, useState, type KeyboardEvent } from "react"

/**
 * The result the arrow keys point at, round the ends, while the focus stays in
 * the search field. It starts from the first again whenever something is typed.
 */
export function useResultCursor({
  query,
  count,
  isSettled,
  onChoose,
}: {
  query: string
  count: number
  /** Whether the results answer what is typed now. */
  isSettled: boolean
  onChoose: (index: number) => void
}) {
  const [cursor, setCursor] = useState({ for: "", index: 0 })
  const index =
    cursor.for === query ? Math.min(cursor.index, Math.max(count - 1, 0)) : 0
  // Enter pressed before the answer came opens what the answer puts first.
  const [awaited, setAwaited] = useState<string | null>(null)
  const isAwaited = awaited === query && isSettled

  useEffect(() => {
    if (!isAwaited) return undefined
    let isCurrent = true
    queueMicrotask(() => {
      if (!isCurrent) return
      setAwaited(null)
      if (count > 0) onChoose(0)
    })
    return () => {
      isCurrent = false
    }
  }, [count, isAwaited, onChoose])

  const point = (next: number) => setCursor({ for: query, index: next })

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === "Enter") {
      event.preventDefault()
      if (!isSettled) setAwaited(query)
      else if (count > 0) onChoose(index)
      return
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    if (count === 0) return
    point((index + (event.key === "ArrowDown" ? 1 : -1) + count) % count)
  }

  return {
    index,
    point,
    restart: () => setCursor({ for: "", index: 0 }),
    onKeyDown,
  }
}
