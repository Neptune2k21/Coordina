import { useCallback, useEffect, useRef, useState } from "react"

type AutosaveStatus = "idle" | "saving" | "saved" | "error"

/**
 * Saves `value` a short while after it stops changing, so forms need no Save button.
 * `flush` saves at once, for example when a sheet closes.
 */
function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<unknown>,
  {
    delay = 600,
    isEqual = Object.is,
  }: { delay?: number; isEqual?: (a: T, b: T) => boolean } = {}
) {
  const [status, setStatus] = useState<AutosaveStatus>("idle")
  const saved = useRef(value)
  const pending = useRef<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const saveRef = useRef(save)

  useEffect(() => {
    saveRef.current = save
  }, [save])

  const run = useCallback(async () => {
    clearTimeout(timer.current)
    const next = pending.current
    if (next === null) return
    pending.current = null
    setStatus("saving")
    try {
      await saveRef.current(next)
      saved.current = next
      setStatus("saved")
    } catch {
      pending.current = next
      setStatus("error")
    }
  }, [])

  useEffect(() => {
    if (isEqual(value, saved.current)) return
    pending.current = value
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void run(), delay)
  }, [value, delay, isEqual, run])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { status, flush: run, retry: run }
}

export { useAutosave }
export type { AutosaveStatus }
