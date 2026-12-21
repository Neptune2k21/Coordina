import { Columns } from "@phosphor-icons/react"
import { Fragment, type Node } from "prosemirror-model"
import { TextSelection } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"

import { isInside, topBlockAt } from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

/**
 * Puts the cursor's top-level block in the first of `count` columns, the
 * others starting empty, and the cursor in the second one.
 */
function intoColumns(view: EditorView, count: number) {
  const { schema } = view.state
  const block = topBlockAt(view.state, view.state.selection.from)
  if (!block) return
  const isEmpty = block.node.isTextblock && block.node.content.size === 0
  const first = isEmpty ? schema.nodes.paragraph.create() : block.node
  const columns = Array.from({ length: count }, (_, index) =>
    schema.nodes.column.create(
      null,
      index === 0 ? first : schema.nodes.paragraph.create()
    )
  )
  const transaction = view.state.tr.replaceWith(
    block.position,
    block.position + block.node.nodeSize,
    schema.nodes.columnList.create(null, columns)
  )
  const secondColumn = block.position + 1 + columns[0].nodeSize
  view.dispatch(
    transaction
      .setSelection(TextSelection.create(transaction.doc, secondColumn + 2))
      .scrollIntoView()
  )
  view.focus()
}

/** Takes every block out of the columns at `position`, one column after the other. */
export function unwrapColumns(view: EditorView, position: number) {
  const node = view.state.doc.nodeAt(position)
  if (node?.type.name !== "columnList") return
  const blocks: Node[] = []
  node.forEach((column) => column.forEach((child) => blocks.push(child)))
  view.dispatch(
    view.state.tr.replaceWith(
      position,
      position + node.nodeSize,
      Fragment.from(blocks)
    )
  )
  view.focus()
}

/** Blocks side by side, in two or three columns. */
export const columns: DocExtension = {
  name: "columns",
  nodes: {
    columnList: {
      group: "block",
      content: "column{2,3}",
      isolating: true,
      parseDOM: [{ tag: "div[data-type=columns]" }],
      toDOM: (node) => [
        "div",
        { "data-type": "columns", "data-count": String(node.childCount) },
        0,
      ],
    },
    column: {
      content: "block+",
      isolating: true,
      parseDOM: [{ tag: "div[data-type=column]" }],
      toDOM: () => ["div", { "data-type": "column" }, 0],
    },
  },
  blocks: (schema) =>
    [2, 3].map((count) => ({
      id: `columns-${count}`,
      label: `${count} columns`,
      description: `${count === 2 ? "Two" : "Three"} blocks side by side.`,
      icon: Columns,
      keywords: "columns side layout grid split",
      apply: (view) => intoColumns(view, count),
      isActive: (state) => isInside(state, schema.nodes.columnList),
    })),
  markdown: {
    nodes: {
      columnList: (state, node) => state.renderContent(node),
      column: (state, node) => state.renderContent(node),
    },
  },
}
