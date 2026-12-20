import { TextT } from "@phosphor-icons/react"
import { chainCommands, exitCode } from "prosemirror-commands"

import {
  isBlock,
  turnIntoTextblock,
} from "@/features/docs/editor/block-commands"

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
  blocks: (schema) => [
    {
      id: "text",
      label: "Text",
      description: "A plain paragraph.",
      icon: TextT,
      keywords: "paragraph plain body",
      apply: (view) => turnIntoTextblock(view, schema.nodes.paragraph),
      isActive: (state) => isBlock(state, schema.nodes.paragraph),
    },
  ],
  markdown: {
    tokens: {
      paragraph: { block: "paragraph" },
      hardbreak: { node: "hardBreak" },
    },
    nodes: {
      paragraph: (state, node) => {
        state.renderInline(node)
        state.closeBlock(node)
      },
      text: (state, node) => state.text(node.text ?? ""),
      hardBreak: (state, node, parent, index) => {
        for (let next = index + 1; next < parent.childCount; next++) {
          if (parent.child(next).type !== node.type) {
            state.write("\\\n")
            return
          }
        }
      },
    },
  },
}
