import { EditorState, TextSelection } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { afterEach, describe, expect, it } from "vitest"

import {
  deleteBlock,
  duplicateBlock,
  insertParagraphAfter,
} from "@/features/docs/editor/block-commands"
import { matchBlocks } from "@/features/docs/editor/block-search"
import {
  buildDocNodeViews,
  buildDocPlugins,
  docBlocks,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import { slashQuery } from "@/features/docs/editor/menu-queries"
import type { DocContent } from "@/types/doc"

const views: EditorView[] = []
afterEach(() => views.splice(0).forEach((view) => view.destroy()))

const paragraph = (text: string): DocContent => ({
  type: "paragraph",
  content: text ? [{ type: "text", text }] : [],
})

function editor(blocks: DocContent[], cursorAt = 1) {
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docSchema.nodeFromJSON({ type: "doc", content: blocks }),
      plugins: buildDocPlugins([slashQuery.plugin({ current: null })]),
    }),
    nodeViews: buildDocNodeViews(),
  })
  views.push(view)
  view.dispatch(
    view.state.tr.setSelection(TextSelection.create(view.state.doc, cursorAt))
  )
  return view
}

const block = (id: string) => docBlocks.find((entry) => entry.id === id)!
/** The blocks of the page, without the empty line always kept at its end. */
const shape = (view: EditorView) => {
  const blocks = (view.state.doc.toJSON() as DocContent).content ?? []
  const last = blocks.at(-1)
  const trimmed =
    blocks.length > 1 && last?.type === "paragraph" && !last.content
      ? blocks.slice(0, -1)
      : blocks
  return trimmed.map((node) => node.type)
}

describe("the blocks the menus offer", () => {
  it("are found by name, id or keyword", () => {
    expect(matchBlocks("code").map((entry) => entry.id)).toEqual(["code"])
    expect(matchBlocks("todo").map((entry) => entry.id)).toEqual(["task-list"])
    expect(matchBlocks("h2").map((entry) => entry.id)).toEqual(["heading-2"])
    expect(matchBlocks("warning").map((entry) => entry.id)).toContain("callout")
    expect(matchBlocks("")).toHaveLength(docBlocks.length)
  })

  it.each([
    ["heading-1", ["heading"]],
    ["bullet-list", ["bulletList"]],
    ["task-list", ["taskList"]],
    ["quote", ["blockquote"]],
    ["code", ["codeBlock"]],
    ["callout", ["callout"]],
    ["toggle", ["toggle"]],
    ["divider", ["horizontalRule"]],
  ])("turn an empty line into %s", (id, expected) => {
    const view = editor([paragraph("")])

    block(id).apply(view)

    expect(shape(view)).toEqual(expected)
  })

  it("keeps the text when a line changes kind, even out of a list", () => {
    const view = editor(
      [
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [paragraph("Ship it")] }],
        },
      ],
      3
    )

    block("heading-2").apply(view)

    expect(shape(view)).toEqual(["heading"])
    expect(view.state.doc.textContent).toBe("Ship it")
    block("ordered-list").apply(view)
    expect(shape(view)).toEqual(["orderedList"])
    expect(view.state.doc.textContent).toBe("Ship it")
  })

  it("adds, duplicates and deletes whole blocks", () => {
    const view = editor([paragraph("one"), paragraph("two")])

    insertParagraphAfter(view, 0)
    expect(view.state.doc.childCount).toBe(3)
    duplicateBlock(view, 0)
    expect(view.state.doc.textContent).toBe("oneonetwo")
    deleteBlock(view, 0)
    deleteBlock(view, 0)
    deleteBlock(view, 0)
    deleteBlock(view, 0)
    expect(shape(view)).toEqual(["paragraph"])
  })
})

describe("the / menu", () => {
  const typed = (view: EditorView, text: string) =>
    view.dispatch(view.state.tr.insertText(text))

  it("opens after a / at the start of a word, with what follows as its query", () => {
    const view = editor([paragraph("")])

    typed(view, "/cod")
    expect(slashQuery.of(view.state)).toEqual({ query: "cod", from: 1, to: 5 })

    typed(view, "  ")
    expect(slashQuery.of(view.state)).toBeNull()
  })

  it("stays closed inside a word and inside code", () => {
    const view = editor([paragraph("and/or")], 7)
    expect(slashQuery.of(view.state)).toBeNull()

    const code = editor(
      [{ type: "codeBlock", content: [{ type: "text", text: "a " }] }],
      3
    )
    typed(code, "/")
    expect(slashQuery.of(code.state)).toBeNull()
  })
})

describe("leaving a code block", () => {
  it("always leaves a line below the last block to go to", () => {
    const view = editor([paragraph("")])

    block("code").apply(view)

    expect(
      (view.state.doc.toJSON() as DocContent).content?.map((node) => node.type)
    ).toEqual(["codeBlock", "paragraph"])
  })

  it("goes to a new line below on Enter from an empty last line", () => {
    const view = editor(
      [
        { type: "codeBlock", content: [{ type: "text", text: "a = 1\n" }] },
        paragraph("after"),
      ],
      7
    )

    view.someProp("handleKeyDown", (handle) =>
      handle(view, new KeyboardEvent("keydown", { key: "Enter" }))
    )

    expect(view.state.doc.firstChild?.textContent).toBe("a = 1")
    expect(shape(view)).toEqual(["codeBlock", "paragraph", "paragraph"])
    expect(view.state.doc.child(2).textContent).toBe("after")
    expect(view.state.selection.$from.parent.type.name).toBe("paragraph")
    expect(view.state.selection.$from.parent.textContent).toBe("")
  })
})

describe("the / menu's query", () => {
  it("takes words with a space between them", () => {
    const view = editor([paragraph("")])
    view.dispatch(view.state.tr.insertText("/heading 2"))

    expect(slashQuery.of(view.state)?.query).toBe("heading 2")
    expect(matchBlocks("heading 2").map((entry) => entry.id)).toEqual([
      "heading-2",
    ])
  })
})
