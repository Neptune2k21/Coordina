import { chainCommands, exitCode } from "prosemirror-commands"

import type { DocExtension } from "@/features/docs/editor/extension"

/** The document, paragraphs, text and line breaks: what every other block sits in. */
export const base: DocExtension = {
  name: "base",
  nodes: {
    doc: { content: "block+" },
    paragraph: {
      group: "block",
      content: "inline*",
      parseDOM: [{ tag: "p" }],
      toDOM: () => ["p", 0],
    },
    text: { group: "inline" },
    hardBreak: {
      group: "inline",
      inline: true,
      selectable: false,
      parseDOM: [{ tag: "br" }],
      toDOM: () => ["br"],
    },
  },
  keymap: (schema) => {
    const insertBreak = chainCommands(exitCode, (state, dispatch) => {
      dispatch?.(
        state.tr
          .replaceSelectionWith(schema.nodes.hardBreak.create())
          .scrollIntoView()
      )
      return true
    })

    return { "Shift-Enter": insertBreak, "Mod-Enter": insertBreak }
  },
}
