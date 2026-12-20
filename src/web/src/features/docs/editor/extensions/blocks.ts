import { setBlockType, wrapIn } from "prosemirror-commands"
import {
  InputRule,
  textblockTypeInputRule,
  wrappingInputRule,
} from "prosemirror-inputrules"
import { TextSelection } from "prosemirror-state"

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
}

/** Code, typed with three backticks; an optional language follows them. */
export const codeBlock: DocExtension = {
  name: "codeBlock",
  nodes: {
    codeBlock: {
      group: "block",
      content: "text*",
      marks: "",
      code: true,
      defining: true,
      attrs: { language: { default: null } },
      parseDOM: [
        {
          tag: "pre",
          preserveWhitespace: "full",
          getAttrs: (dom) => ({ language: dom.dataset.language ?? null }),
        },
      ],
      toDOM: (node) => [
        "pre",
        node.attrs.language
          ? { "data-language": String(node.attrs.language) }
          : {},
        ["code", 0],
      ],
    },
  },
  inputRules: (schema) => [
    textblockTypeInputRule(
      /^```([a-z0-9+#-]*)\s$/i,
      schema.nodes.codeBlock,
      (match) => ({
        language: match[1] || null,
      })
    ),
  ],
  keymap: (schema) => ({ "Mod-Alt-c": setBlockType(schema.nodes.codeBlock) }),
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
}
