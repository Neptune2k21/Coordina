import type { EditorView } from "prosemirror-view"
import { useEffect, useReducer, useState } from "react"

/** Re-renders while shown when the page scrolls or resizes, so overlays follow the text. */
export function useViewportTick(isActive: boolean) {
  const [, tick] = useReducer((count: number) => count + 1, 0)

  useEffect(() => {
    if (!isActive) return
    window.addEventListener("scroll", tick, { capture: true, passive: true })
    window.addEventListener("resize", tick)
    return () => {
      window.removeEventListener("scroll", tick, { capture: true })
      window.removeEventListener("resize", tick)
    }
  }, [isActive])
}

/** Whether the editor has focus and whether a pointer is pressed on it, kept current. */
export function useEditorFocus(view: EditorView) {
  const [hasFocus, setHasFocus] = useState(() => view.hasFocus())
  const [isPressing, setIsPressing] = useState(false)

  useEffect(() => {
    const dom = view.dom
    const onFocus = () => setHasFocus(true)
    const onBlur = () => setHasFocus(false)
    const onDown = () => setIsPressing(true)
    const onUp = () => setIsPressing(false)
    dom.addEventListener("focus", onFocus)
    dom.addEventListener("blur", onBlur)
    dom.addEventListener("mousedown", onDown)
    window.addEventListener("mouseup", onUp)
    return () => {
      dom.removeEventListener("focus", onFocus)
      dom.removeEventListener("blur", onBlur)
      dom.removeEventListener("mousedown", onDown)
      window.removeEventListener("mouseup", onUp)
    }
  }, [view])

  return { hasFocus, isPressing }
}
