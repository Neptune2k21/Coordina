import { useEffect, useRef } from "react"

const SEQUENCE_WINDOW_MS = 1000
const MODIFIER_KEYS = new Set(["Shift", "Control", "Meta", "Alt"])

/** The modifier of "mod+k", as this computer's keyboard names it. */
const modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  )
}

function matches(event: KeyboardEvent, key: string) {
  const parts = key.toLowerCase().split("+")
  const base = parts.pop()
  const wantsMod = parts.includes("mod")
  const hasMod = event.metaKey || event.ctrlKey

  return (
    event.key.toLowerCase() === base && wantsMod === hasMod && !event.altKey
  )
}

/**
 * Runs `handler` on a key ("c", "/", "mod+k") or a sequence of keys ("g p").
 * Keys typed into a field are ignored, except shortcuts with a modifier.
 */
function useShortcut(
  shortcut: string,
  handler: (event: KeyboardEvent) => void,
  { enabled = true }: { enabled?: boolean } = {}
) {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!enabled) return undefined
    const steps = shortcut.split(" ")
    let step = 0
    let last = 0

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || MODIFIER_KEYS.has(event.key)) return
      const now = Date.now()
      if (step > 0 && now - last > SEQUENCE_WINDOW_MS) step = 0

      const expected = steps[step]
      if (!expected.includes("mod+") && isTyping(event.target)) {
        step = 0
        return
      }

      if (matches(event, expected)) step += 1
      else step = matches(event, steps[0]) ? 1 : 0
      last = now

      if (step === steps.length) {
        step = 0
        event.preventDefault()
        handlerRef.current(event)
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [shortcut, enabled])
}

export { modKey, useShortcut }
