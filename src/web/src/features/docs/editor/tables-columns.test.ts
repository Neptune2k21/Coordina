import { EditorState, TextSelection } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { afterEach, describe, expect, it } from "vitest"

import {
  buildDocNodeViews,
  buildDocPlugins,
  docBlocks,
  docMarkdown,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import { unwrapColumns } from "@/features/docs/editor/extensions/columns"
import type { DocContent } from "@/types/doc"

const views: EditorView[] = []
afterEach(() => views.splice(0).forEach((view) => view.destroy()))

function editor(blocks: DocContent[], cursorAt = 1) {
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docSchema.nodeFromJSON({ type: "doc", content: blocks }),
      plugins: buildDocPlugins(),
    }),
    nodeViews: buildDocNodeViews(),
  })
  views.push(view)
  view.dispatch(
    view.state.tr.setSelection(TextSelection.create(view.state.doc, cursorAt))
  )
  return view
}

const paragraph = (text: string): DocContent => ({
  type: "paragraph",
  content: text ? [{ type: "text", text }] : [],
})
const block = (id: string) => docBlocks.find((entry) => entry.id === id)!
const press = (view: EditorView, key: string, shiftKey = false) =>
  view.someProp("handleKeyDown", (handle) =>
    handle(view, new KeyboardEvent("keydown", { key, shiftKey }))
  )

describe("tables", () => {
  it("start with a header row and the cursor in the first cell", () => {
    const view = editor([paragraph("")])

    block("table").apply(view)
    view.dispatch(view.state.tr.insertText("Plan"))

    const table = view.state.doc.firstChild!
    expect(table.type.name).toBe("table")
    expect(table.childCount).toBe(3)
    expect(table.firstChild!.firstChild!.type.name).toBe("tableHeader")
    expect(table.firstChild!.firstChild!.textContent).toBe("Plan")
  })

  it("move with Tab, and Tab in the last cell adds a row", () => {
    const view = editor([paragraph("")])
    block("table").apply(view)

    for (let cell = 0; cell < 8; cell++) press(view, "Tab")
    view.dispatch(view.state.tr.insertText("last"))
    press(view, "Tab")
    view.dispatch(view.state.tr.insertText("new row"))

    const table = view.state.doc.firstChild!
    expect(table.child(2).lastChild!.textContent).toBe("last")
    expect(table.childCount).toBe(4)
    expect(table.child(3).firstChild!.textContent).toBe("new row")
  })

  it("read and write GitHub Markdown tables", () => {
    const markdown =
      "| Card | Size |\n| --- | --- |\n| Checkout | L |\n| Push \\| email | M |"

    const doc = docMarkdown.parse(markdown)

    expect(doc.firstChild!.type.name).toBe("table")
    expect(doc.firstChild!.child(2).firstChild!.textContent).toBe(
      "Push | email"
    )
    expect(docMarkdown.serialize(doc)).toBe(markdown)
  })

  it.each([
    String.raw`a\|b`,
    String.raw`C:\temp\ `.trim(),
    String.raw`\\|\\`,
    "*stars* and __init__",
    "[click](https://coordina.app)",
    "`code`",
  ])("keep the text of a cell through Markdown: %s", (text) => {
    const cells = (type: string, first: string): DocContent => ({
      type: "tableRow",
      content: [first, "next"].map((value) => ({
        type,
        content: [paragraph(value)],
      })),
    })
    const doc = docSchema.nodeFromJSON({
      type: "doc",
      content: [
        {
          type: "table",
          content: [cells("tableHeader", "Head"), cells("tableCell", text)],
        },
      ],
    })

    const row = docMarkdown
      .parse(docMarkdown.serialize(doc))
      .firstChild!.child(1)

    expect(row.childCount).toBe(2)
    expect((row.child(0).toJSON() as DocContent).content).toEqual([
      paragraph(text),
    ])
    expect(row.child(1).textContent).toBe("next")
  })
})

describe("columns", () => {
  it("put the block in the first column and the cursor in the second", () => {
    const view = editor([paragraph("Left side")], 3)

    block("columns-2").apply(view)
    view.dispatch(view.state.tr.insertText("Right side"))

    const columns = view.state.doc.firstChild!
    expect(columns.type.name).toBe("columnList")
    expect(columns.childCount).toBe(2)
    expect(columns.child(0).textContent).toBe("Left side")
    expect(columns.child(1).textContent).toBe("Right side")
  })

  it("come apart into their blocks, one column after the other", () => {
    const view = editor([paragraph("One")], 3)
    block("columns-3").apply(view)
    view.dispatch(view.state.tr.insertText("Two"))

    unwrapColumns(view, 0)

    const texts: string[] = []
    view.state.doc.forEach((node) => texts.push(node.textContent))
    expect(texts.slice(0, 2)).toEqual(["One", "Two"])
    expect(view.state.doc.firstChild!.type.name).toBe("paragraph")
  })
})
