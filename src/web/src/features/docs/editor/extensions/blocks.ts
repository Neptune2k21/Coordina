import { Minus, Quotes } from "@phosphor-icons/react"
import { wrapIn } from "prosemirror-commands"
import { InputRule, wrappingInputRule } from "prosemirror-inputrules"
import { TextSelection } from "prosemirror-state"

import {
  insertLeaf,
  isInside,
  wrapInto,
} from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

/** Quotes, typed with `>` and a space. */
export const blockquote: DocExtension = {
  name: "blockquote",
  nodes: {
    blockquote: {
      group: "block",
      content: "block+",
      defining: true,
      parseDOM: [{ tag: "blockquote" }],
      toDOM: () => ["blockquote", 0],
    },
  },
  inputRules: (schema) => [
    wrappingInputRule(/^\s*>\s$/, schema.nodes.blockquote),
  ],
  keymap: (schema) => ({ "Mod-Shift-b": wrapIn(schema.nodes.blockquote) }),
  blocks: (schema) => [
    {
      id: "quote",
      label: "Quote",
      description: "Words someone said or wrote.",
      icon: Quotes,
      keywords: "blockquote citation",
      shortcut: "> ",
      apply: (view) => wrapInto(view, schema.nodes.blockquote),
      isActive: (state) => isInside(state, schema.nodes.blockquote),
    },
  ],
  markdown: {
    tokens: { blockquote: { block: "blockquote" } },
    nodes: {
      blockquote: (state, node) =>
        state.wrapBlock("> ", null, node, () => state.renderContent(node)),
    },
  },
}

/** A divider, typed with three dashes. */
export const horizontalRule: DocExtension = {
  name: "horizontalRule",
  nodes: {
    horizontalRule: {
      group: "block",
      parseDOM: [{ tag: "hr" }],
      toDOM: () => ["hr"],
    },
  },
  inputRules: (schema) => [
    new InputRule(/^(?:---|___|\*\*\*)$/, (state, _match, start) => {
      const block = state.doc.resolve(start)
      const transaction = state.tr.replaceWith(block.before(), block.after(), [
        schema.nodes.horizontalRule.create(),
        schema.nodes.paragraph.create(),
      ])
      // Writing goes on in the new paragraph below the divider.
      return transaction.setSelection(
        TextSelection.create(transaction.doc, block.before() + 2)
      )
    }),
  ],
  blocks: (schema) => [
    {
      id: "divider",
      label: "Divider",
      description: "A line between sections.",
      icon: Minus,
      keywords: "separator line rule hr",
      shortcut: "---",
      apply: (view) => insertLeaf(view, schema.nodes.horizontalRule),
      isActive: () => false,
    },
  ],
  markdown: {
    tokens: { hr: { node: "horizontalRule" } },
    nodes: {
      horizontalRule: (state, node) => {
        state.write("---")
        state.closeBlock(node)
      },
    },
  },
}
