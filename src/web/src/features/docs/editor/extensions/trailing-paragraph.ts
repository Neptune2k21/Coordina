import { Plugin, PluginKey } from "prosemirror-state"

import type { DocExtension } from "@/features/docs/editor/extension"

const key = new PluginKey("trailingParagraph")

/**
 * Keeps an empty paragraph at the end of the page whenever the last block is
 * not one, so there is always a line to click or arrow down to below code, a
 * callout, a toggle or a divider.
 */
export const trailingParagraph: DocExtension = {
  name: "trailingParagraph",
  plugins: (schema) => [
    new Plugin({
      key,
      appendTransaction: (_transactions, _old, state) => {
        const last = state.doc.lastChild
        if (last?.type === schema.nodes.paragraph) return null
        return state.tr
          .insert(state.doc.content.size, schema.nodes.paragraph.create())
          .setMeta("addToHistory", false)
      },
    }),
  ],
}
