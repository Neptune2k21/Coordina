import { TextHOne, TextHThree, TextHTwo } from "@phosphor-icons/react"
import { setBlockType } from "prosemirror-commands"
import { textblockTypeInputRule } from "prosemirror-inputrules"

import {
  isBlock,
  turnIntoTextblock,
} from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

const icons = { 1: TextHOne, 2: TextHTwo, 3: TextHThree }
const sizes = { 1: "Big", 2: "Medium", 3: "Small" }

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
  blocks: (schema) =>
    levels.map((level) => ({
      id: `heading-${level}`,
      label: `Heading ${level}`,
      description: `${sizes[level]} section heading.`,
      icon: icons[level],
      keywords: `title h${level} section`,
      shortcut: `${"#".repeat(level)} `,
      apply: (view) => turnIntoTextblock(view, schema.nodes.heading, { level }),
      isActive: (state) => isBlock(state, schema.nodes.heading, { level }),
    })),
  markdown: {
    tokens: {
      heading: {
        block: "heading",
        getAttrs: (token) => ({
          level: Math.min(3, Number(token.tag.slice(1))),
        }),
      },
    },
    nodes: {
      heading: (state, node) => {
        state.write(`${"#".repeat(Number(node.attrs.level))} `)
        state.renderInline(node)
        state.closeBlock(node)
      },
    },
  },
}
