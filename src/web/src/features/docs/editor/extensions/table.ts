import { Table } from "@phosphor-icons/react"
import type { Node, NodeSpec } from "prosemirror-model"
import { TextSelection } from "prosemirror-state"
import {
  columnResizing,
  goToNextCell,
  isInTable,
  tableEditing,
  tableNodes,
} from "prosemirror-tables"
import type { EditorView } from "prosemirror-view"

import {
  insertParagraphAfter,
  topBlockAt,
} from "@/features/docs/editor/block-commands"
import { mentionHref } from "@/features/docs/editor/entity-links"
import type { DocExtension } from "@/features/docs/editor/extension"
import type { MentionKind } from "@/features/docs/model/project-links"

const names: Record<string, string> = {
  table: "table",
  table_row: "tableRow",
  table_cell: "tableCell",
  table_header: "tableHeader",
}

/** prosemirror-tables' node specs, renamed to our camelCase names. */
function renamedTableNodes() {
  const specs = tableNodes({
    tableGroup: "block",
    cellContent: "paragraph+",
    cellAttributes: {},
  })
  const rename = (content: string | undefined) =>
    content?.replace(/table_\w+/g, (name) => names[name] ?? name)
  return Object.fromEntries(
    Object.entries(specs).map(([name, spec]): [string, NodeSpec] => [
      names[name],
      { ...spec, content: rename(spec.content) },
    ])
  )
}

/** A new table: a header row and two rows, three columns, the cursor in its first cell. */
function insertTable(view: EditorView, rows = 3, columns = 3) {
  const { schema } = view.state
  const cell = (header: boolean) =>
    (header ? schema.nodes.tableHeader : schema.nodes.tableCell).create(
      null,
      schema.nodes.paragraph.create()
    )
  const table = schema.nodes.table.create(
    null,
    Array.from({ length: rows }, (_, row) =>
      schema.nodes.tableRow.create(
        null,
        Array.from({ length: columns }, () => cell(row === 0))
      )
    )
  )

  const { $from } = view.state.selection
  const block = topBlockAt(view.state, $from.pos)
  if (!block) return
  const isEmpty = block.node.isTextblock && block.node.content.size === 0
  const at = isEmpty ? block.position : block.position + block.node.nodeSize
  const transaction = isEmpty
    ? view.state.tr.replaceWith(
        block.position,
        block.position + block.node.nodeSize,
        table
      )
    : view.state.tr.insert(at, table)
  view.dispatch(
    transaction
      .setSelection(TextSelection.create(transaction.doc, at + 4))
      .scrollIntoView()
  )
  view.focus()
}

/** A cell's text for Markdown: its paragraphs on one line, kept literal. */
function cellText(cell: Node) {
  const lines: string[] = []
  cell.forEach((paragraph) => {
    let line = ""
    paragraph.forEach((inline) => {
      const text = inline.textContent.replace(/[\\|`*_~[\]]/g, "\\$&")
      line +=
        inline.type.name === "mention"
          ? `[${text}](${mentionHref(inline.attrs.kind as MentionKind, String(inline.attrs.id))})`
          : text
    })
    lines.push(line)
  })
  return lines.join(" ").trim()
}

/**
 * Tables: a header row, cells with text, resizable columns; Tab moves to the
 * next cell and adds a row at the end.
 */
export const table: DocExtension = {
  name: "table",
  nodes: renamedTableNodes(),
  keymap: () => ({
    Tab: (state, dispatch, view) => {
      if (!isInTable(state)) return false
      if (goToNextCell(1)(state, dispatch)) return true
      // From the last cell, Tab adds a row and goes on in it.
      if (view) insertRowBelowAndGo(view)
      return true
    },
    "Shift-Tab": goToNextCell(-1),
  }),
  plugins: () => [columnResizing({ cellMinWidth: 80 }), tableEditing()],
  blocks: () => [
    {
      id: "table",
      label: "Table",
      description: "Rows and columns, with a header row.",
      icon: Table,
      keywords: "grid rows columns spreadsheet",
      apply: (view) => insertTable(view),
      isActive: (state) => isInTable(state),
    },
  ],
  markdown: {
    tokens: {
      table: { block: "table" },
      thead: { ignore: true },
      tbody: { ignore: true },
      tr: { block: "tableRow" },
      th: { block: "tableHeader" },
      td: { block: "tableCell" },
    },
    nodes: {
      table: (state, node) => {
        const rows: string[][] = []
        node.forEach((row) => {
          const cells: string[] = []
          row.forEach((cell) => cells.push(cellText(cell)))
          rows.push(cells)
        })
        const width = Math.max(...rows.map((row) => row.length))
        const line = (cells: string[]) =>
          `| ${Array.from({ length: width }, (_, index) => cells[index] ?? "").join(" | ")} |`
        state.write(
          [
            line(rows[0]),
            line(Array.from({ length: width }, () => "---")),
            ...rows.slice(1).map(line),
          ].join("\n")
        )
        state.closeBlock(node)
      },
    },
  },
}

function insertRowBelowAndGo(view: EditorView) {
  const { $from } = view.state.selection
  for (let depth = $from.depth; depth > 0; depth--) {
    const row = $from.node(depth)
    if (row.type.name !== "tableRow") continue
    const after = $from.after(depth)
    const cells = Array.from({ length: row.childCount }, () =>
      view.state.schema.nodes.tableCell.create(
        null,
        view.state.schema.nodes.paragraph.create()
      )
    )
    const transaction = view.state.tr.insert(
      after,
      view.state.schema.nodes.tableRow.create(null, cells)
    )
    view.dispatch(
      transaction
        .setSelection(TextSelection.create(transaction.doc, after + 3))
        .scrollIntoView()
    )
    return
  }
  insertParagraphAfter(view, $from.pos)
}
