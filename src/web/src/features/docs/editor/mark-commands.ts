import type { MarkType } from "prosemirror-model"
import type { EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"

import { isSafeHref } from "@/features/docs/editor/extensions/marks"

/** Whether the selection, or what the next typed text gets, carries a mark. */
export function isMarkActive(state: EditorState, type: MarkType) {
  const { from, to, empty, $from } = state.selection
  return empty
    ? Boolean(type.isInSet(state.storedMarks ?? $from.marks()))
    : state.doc.rangeHasMark(from, to, type)
}

/** The link the cursor is in, with its extent, or null. */
export function linkAt(state: EditorState) {
  const link = state.schema.marks.link
  const { $from } = state.selection
  const mark =
    link.isInSet($from.marks()) ?? link.isInSet($from.nodeAfter?.marks ?? [])
  if (!mark) return null

  // The run of text carrying this same link, around the cursor.
  const start = $from.start()
  let run: { from: number; to: number } | null = null
  let found: { from: number; to: number } | null = null
  $from.parent.forEach((child, offset) => {
    const childFrom = start + offset
    const childTo = childFrom + child.nodeSize
    run = mark.isInSet(child.marks)
      ? { from: run?.from ?? childFrom, to: childTo }
      : null
    if (run && run.from <= $from.pos && $from.pos <= run.to) found = { ...run }
  })
  const extent = found as { from: number; to: number } | null

  return extent ? { href: String(mark.attrs.href), ...extent } : null
}

/**
 * What a person typed as a link, made into one: a bare domain gets https://,
 * anything that could run a script is refused (null).
 */
export function normalizeHref(input: string) {
  const href = input.trim()
  if (!href) return null
  const withScheme =
    /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("/")
      ? href
      : /^[^\s/]+\.[^\s]+$/.test(href)
        ? `https://${href}`
        : null
  return withScheme && isSafeHref(withScheme) ? withScheme : null
}

/**
 * Links the selection, or the link the cursor is in, to `href`; removes the
 * link when `href` is null.
 */
export function setLink(view: EditorView, href: string | null) {
  const { state } = view
  const type = state.schema.marks.link
  const existing = state.selection.empty ? linkAt(state) : null
  const from = existing?.from ?? state.selection.from
  const to = existing?.to ?? state.selection.to
  if (from === to) return

  const transaction = state.tr.removeMark(from, to, type)
  if (href) transaction.addMark(from, to, type.create({ href }))
  view.dispatch(transaction)
  view.focus()
}

/** Colours the selection's text or highlight, or clears it with null. */
export function setColor(
  view: EditorView,
  type: MarkType,
  color: string | null
) {
  const { state } = view
  const { from, to, empty } = state.selection
  if (empty) return
  const transaction = state.tr.removeMark(from, to, type)
  if (color) transaction.addMark(from, to, type.create({ color }))
  view.dispatch(transaction)
  view.focus()
}
