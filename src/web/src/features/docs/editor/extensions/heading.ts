import { setBlockType } from "prosemirror-commands"
import { textblockTypeInputRule } from "prosemirror-inputrules"

import type { DocExtension } from "@/features/docs/editor/extension"

const levels = [1, 2, 3] as const

/** Headings 1 to 3, typed with `#`, `##` or `###` and a space. */
export const heading: DocExtension = {
  name: "heading",
  nodes: {
    heading: {
      group: "block",
      content: "inline*",
      defining: true,
      attrs: { level: { default: 2, validate: "number" } },
      parseDOM: levels.map((level) => ({ tag: `h${level}`, attrs: { level } })),
      toDOM: (node) => [`h${String(node.attrs.level)}`, 0],
    },
  },
  inputRules: (schema) => [
    textblockTypeInputRule(/^(#{1,3})\s$/, schema.nodes.heading, (match) => ({
      level: match[1].length,
    })),
  ],
  keymap: (schema) => ({
    "Mod-Alt-0": setBlockType(schema.nodes.paragraph),
    ...Object.fromEntries(
      levels.map((level) => [
        `Mod-Alt-${level}`,
        setBlockType(schema.nodes.heading, { level }),
      ])
    ),
  }),
}
