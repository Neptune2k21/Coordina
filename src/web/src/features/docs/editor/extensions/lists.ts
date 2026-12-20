import { ListBullets, ListNumbers } from "@phosphor-icons/react"
import { wrappingInputRule } from "prosemirror-inputrules"
import {
  liftListItem,
  sinkListItem,
  splitListItem,
} from "prosemirror-schema-list"

import { isInside, turnIntoList } from "@/features/docs/editor/block-commands"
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
  blocks: (schema) => [
    {
      id: "bullet-list",
      label: "Bulleted list",
      description: "A simple list.",
      icon: ListBullets,
      keywords: "bullets unordered ul",
      shortcut: "- ",
      apply: (view) => turnIntoList(view, schema.nodes.bulletList),
      isActive: (state) => isInside(state, schema.nodes.bulletList),
    },
    {
      id: "ordered-list",
      label: "Numbered list",
      description: "Steps in order.",
      icon: ListNumbers,
      keywords: "numbers ordered ol steps",
      shortcut: "1. ",
      apply: (view) => turnIntoList(view, schema.nodes.orderedList),
      isActive: (state) => isInside(state, schema.nodes.orderedList),
    },
  ],
  markdown: {
    tokens: {
      bullet_list: { block: "bulletList" },
      ordered_list: {
        block: "orderedList",
        getAttrs: (token) => ({ start: Number(token.attrGet("start") ?? 1) }),
      },
      list_item: { block: "listItem" },
    },
    nodes: {
      bulletList: (state, node) => state.renderList(node, "  ", () => "- "),
      orderedList: (state, node) => {
        const start = Number(node.attrs.start)
        const width = String(start + node.childCount - 1).length
        state.renderList(node, " ".repeat(width + 2), (index) => {
          const number = String(start + index)
          return `${" ".repeat(width - number.length)}${number}. `
        })
      },
      listItem: (state, node) => state.renderContent(node),
    },
  },
}
