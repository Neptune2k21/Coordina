import { wrappingInputRule } from "prosemirror-inputrules"
import {
  liftListItem,
  sinkListItem,
  splitListItem,
} from "prosemirror-schema-list"

import type { DocExtension } from "@/features/docs/editor/extension"

/** Bulleted and numbered lists, typed with `-`, `*` or `1.` and a space. */
export const lists: DocExtension = {
  name: "lists",
  nodes: {
    bulletList: {
      group: "block",
      content: "listItem+",
      parseDOM: [{ tag: "ul:not([data-type=task-list])" }],
      toDOM: () => ["ul", 0],
    },
    orderedList: {
      group: "block",
      content: "listItem+",
      attrs: { start: { default: 1, validate: "number" } },
      parseDOM: [
        {
          tag: "ol",
          getAttrs: (dom) => ({
            start: Number(dom.getAttribute("start") ?? 1),
          }),
        },
      ],
      toDOM: (node) =>
        node.attrs.start === 1
          ? ["ol", 0]
          : ["ol", { start: String(node.attrs.start) }, 0],
    },
    listItem: {
      content: "paragraph block*",
      defining: true,
      parseDOM: [{ tag: "li:not([data-type=task-item])" }],
      toDOM: () => ["li", 0],
    },
  },
  inputRules: (schema) => [
    wrappingInputRule(/^\s*([-*])\s$/, schema.nodes.bulletList),
    wrappingInputRule(
      /^(\d+)\.\s$/,
      schema.nodes.orderedList,
      (match) => ({ start: Number(match[1]) }),
      (match, node) =>
        node.childCount + Number(node.attrs.start) === Number(match[1])
    ),
  ],
  keymap: (schema) => ({
    Enter: splitListItem(schema.nodes.listItem),
    Tab: sinkListItem(schema.nodes.listItem),
    "Shift-Tab": liftListItem(schema.nodes.listItem),
  }),
}
