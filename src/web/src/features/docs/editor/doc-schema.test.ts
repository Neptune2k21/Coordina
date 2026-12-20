import { EditorState, TextSelection } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { afterEach, describe, expect, it } from "vitest"

import {
  buildDocNodeViews,
  buildDocPlugins,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import type { DocContent } from "@/types/doc"

const views: EditorView[] = []

afterEach(() => views.splice(0).forEach((view) => view.destroy()))

function editor(
  content: DocContent = { type: "doc", content: [{ type: "paragraph" }] }
) {
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docSchema.nodeFromJSON(content),
      plugins: buildDocPlugins(),
    }),
    nodeViews: buildDocNodeViews(),
  })
  views.push(view)
  view.dispatch(view.state.tr.setSelection(TextSelection.atEnd(view.state.doc)))
  return view
}

/** Types like a person does: each character goes through the input rules. */
function type(view: EditorView, text: string) {
  for (const character of text) {
    const { from, to } = view.state.selection
    const handled = view.someProp("handleTextInput", (handler) =>
      handler(view, from, to, character, () =>
        view.state.tr.insertText(character, from, to)
      )
    )
    if (!handled) view.dispatch(view.state.tr.insertText(character, from, to))
  }
}

/** The blocks of the page, without the empty line always kept at its end. */
const blocks = (view: EditorView) => {
  const all = (view.state.doc.toJSON() as DocContent).content ?? []
  const last = all.at(-1)
  const trimmed =
    all.length > 1 && last?.type === "paragraph" && !last.content
      ? all.slice(0, -1)
      : all
  return trimmed.map((node) => node.type)
}

describe("the editor's schema", () => {
  it("reads the documents the API's templates start with", () => {
    const template: DocContent = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Steps" }],
        },
        { type: "paragraph" },
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "orderedList",
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [{ type: "paragraph" }],
            },
          ],
        },
      ],
    }

    const node = docSchema.nodeFromJSON(template)

    expect(() => node.check()).not.toThrow()
    expect(node.toJSON()).toMatchObject(template)
  })

  it.each([
    ["# ", "heading"],
    ["- ", "bulletList"],
    ["1. ", "orderedList"],
    ["[] ", "taskList"],
    ["> ", "blockquote"],
    ["``` ", "codeBlock"],
  ])("turns %j at the start of a line into a %s", (shortcut, block) => {
    const view = editor()

    type(view, shortcut)

    expect(blocks(view)).toEqual([block])
  })

  it("keeps the heading level typed", () => {
    const view = editor()

    type(view, "### Risks")

    expect(view.state.doc.firstChild?.attrs.level).toBe(3)
    expect(view.state.doc.textContent).toBe("Risks")
  })

  it("marks text typed between delimiters and drops them", () => {
    const view = editor()

    type(view, "a **bold** and *soft* and `code` word")

    const paragraph = view.state.doc.firstChild!
    const marked = (name: string) => {
      const parts: string[] = []
      paragraph.forEach((child) => {
        if (child.marks.some((mark) => mark.type.name === name))
          parts.push(child.text ?? "")
      })
      return parts
    }
    expect(paragraph.textContent).toBe("a bold and soft and code word")
    expect(marked("bold")).toEqual(["bold"])
    expect(marked("italic")).toEqual(["soft"])
    expect(marked("code")).toEqual(["code"])
  })

  it("links text typed as [text](url), but never to a script", () => {
    const view = editor()

    type(
      view,
      "see [the spec](https://coordina.app/spec) and [x](javascript:alert(1))"
    )

    const links: string[] = []
    view.state.doc.descendants((node) => {
      const link = node.marks.find((mark) => mark.type.name === "link")
      if (link) links.push(`${node.text ?? ""} → ${String(link.attrs.href)}`)
    })
    expect(links).toEqual(["the spec → https://coordina.app/spec"])
  })

  it("turns three dashes into a divider and goes on below it", () => {
    const view = editor()

    type(view, "---next")

    expect(blocks(view)).toEqual(["horizontalRule", "paragraph"])
    expect(view.state.doc.lastChild?.textContent).toBe("next")
  })

  it("ticks a to-do when its checkbox is clicked", () => {
    const view = editor({
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [{ type: "taskItem", content: [{ type: "paragraph" }] }],
        },
      ],
    })

    view.dom.querySelector<HTMLInputElement>("input[type=checkbox]")!.click()

    expect(view.state.doc.firstChild?.firstChild?.attrs.checked).toBe(true)
  })
})
