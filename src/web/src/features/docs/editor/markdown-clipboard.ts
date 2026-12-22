import type { EditorView } from "prosemirror-view"

import { topBlockAt } from "@/features/docs/editor/block-commands"
import { docMarkdown } from "@/features/docs/editor/doc-schema"
import { withLiveNames } from "@/features/docs/editor/extensions/mention"
import { toast } from "@/lib/toast"

/** Copies a range, or the top-level block at `from` when no end is given, as Markdown. */
export function copyAsMarkdown(view: EditorView, from: number, to?: number) {
  const block = topBlockAt(view.state, from)
  if (!block) return
  const [start, end] =
    to === undefined
      ? [block.position, block.position + block.node.nodeSize]
      : [from, to]
  const markdown = docMarkdown.serialize(
    withLiveNames(view.state, view.state.doc.cut(start, end))
  )
  void navigator.clipboard
    ?.writeText(markdown)
    .then(() => toast({ message: "Copied as Markdown" }))
}
