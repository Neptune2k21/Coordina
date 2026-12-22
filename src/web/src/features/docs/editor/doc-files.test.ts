import { EditorState, TextSelection } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  docFilesPlugin,
  foreignFiles,
  insertFiles,
  plainFileName,
  type DocFiles,
} from "@/features/docs/editor/doc-files"
import {
  buildDocNodeViews,
  buildDocPlugins,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import type { DocContent, DocFile } from "@/types/doc"

const views: EditorView[] = []
afterEach(() => views.splice(0).forEach((view) => view.destroy()))

const saved = (name: string, isImage: boolean): DocFile => ({
  id: `${name}-id`,
  pageId: "page",
  name,
  contentType: isImage ? "image/png" : "application/pdf",
  size: 2048,
  isImage,
  isReady: true,
  createdAt: "2027-02-19T09:00:00Z",
})

const id = (digit: string) => `${digit.repeat(8)}-0000-4000-8000-000000000000`
const here = [id("a"), id("b"), id("c")].join("/")
const elsewhere = [id("a"), id("b"), id("d")].join("/")

function editor(
  blocks: DocContent[],
  cursorAt: number,
  report = vi.fn(),
  adopt: DocFiles["adopt"] = () => Promise.reject(new Error("unexpected"))
) {
  const files: DocFiles = {
    upload: (file) =>
      Promise.resolve(saved(file.name, file.type.startsWith("image/"))),
    source: here,
    adopt,
    urlOf: () => Promise.resolve("blob:image"),
    download: () => Promise.resolve(),
    report,
  }
  const view = new EditorView(document.createElement("div"), {
    state: EditorState.create({
      doc: docSchema.nodeFromJSON({ type: "doc", content: blocks }),
      plugins: buildDocPlugins([docFilesPlugin(files, docSchema)]),
    }),
    nodeViews: buildDocNodeViews(),
  })
  views.push(view)
  view.dispatch(
    view.state.tr.setSelection(TextSelection.create(view.state.doc, cursorAt))
  )
  return view
}

const types = (view: EditorView) => {
  const names: string[] = []
  view.state.doc.forEach((node) => names.push(node.type.name))
  return names
}

describe("adding files", () => {
  it("puts an image after the line the cursor is on, and a file card in place of an empty line", async () => {
    const report = vi.fn()
    const view = editor(
      [
        { type: "paragraph", content: [{ type: "text", text: "Intro" }] },
        { type: "paragraph" },
      ],
      3,
      report
    )

    await insertFiles(view, [
      new File(["x"], "mockup.png", { type: "image/png" }),
    ])
    await insertFiles(
      view,
      [new File(["x"], "brief.pdf", { type: "application/pdf" })],
      view.state.doc.content.size - 1
    )

    expect(report).not.toHaveBeenCalled()
    expect(types(view)).toEqual(["paragraph", "image", "file", "paragraph"])
    expect(view.state.doc.child(1).attrs).toMatchObject({
      fileId: "mockup.png-id",
      name: "mockup.png",
    })
    expect(view.state.doc.child(2).attrs).toMatchObject({
      fileId: "brief.pdf-id",
      size: 2048,
    })
  })

  it("puts a dropped file where it was dropped", async () => {
    const report = vi.fn()
    const view = editor(
      [
        { type: "paragraph", content: [{ type: "text", text: "First" }] },
        { type: "paragraph", content: [{ type: "text", text: "Second" }] },
      ],
      1,
      report
    )

    await insertFiles(
      view,
      [new File(["x"], "drop.png", { type: "image/png" })],
      3
    )

    expect(report).not.toHaveBeenCalled()
    expect(types(view).slice(0, 3)).toEqual(["paragraph", "image", "paragraph"])
  })
})

describe("a document written outside the editor", () => {
  it("shows an unsafe link as text that goes nowhere", () => {
    const link = (href: string): DocContent => ({
      type: "text",
      text: href,
      marks: [{ type: "link", attrs: { href } }],
    })
    const view = editor(
      [
        {
          type: "paragraph",
          content: [link("javascript:alert(1)"), link("https://coordina.app")],
        },
      ],
      1
    )

    const hrefs = [...view.dom.querySelectorAll("a")].map((anchor) =>
      anchor.getAttribute("href")
    )

    expect(hrefs).toEqual([null, "https://coordina.app"])
  })

  it.each([
    ["invoice\u202efdp.exe", "invoicefdp.exe"],
    ["two\nlines.pdf", "twolines.pdf"],
    ["résumé.pdf", "résumé.pdf"],
  ])("shows the file name %j as %j", (name, expected) => {
    expect(plainFileName(name)).toBe(expected)
  })
})

describe("pasting from another page", () => {
  const markup = (source: string) =>
    `<figure data-type="image" data-file="${id("1")}" data-source="${source}"><img alt="plan.png"></figure>`

  it("copies the image into this page and shows the copy", async () => {
    const adopt = vi.fn(() => Promise.resolve(saved("copy", true)))
    const view = editor([{ type: "paragraph" }], 1, vi.fn(), adopt)

    view.pasteHTML(markup(elsewhere), new Event("paste") as ClipboardEvent)
    await vi.waitFor(() =>
      expect(view.state.doc.child(0).attrs.fileId).toBe("copy-id")
    )

    expect(adopt).toHaveBeenCalledWith(elsewhere, id("1"), "plan.png")
  })

  it("says so when the image cannot be read there", async () => {
    const report = vi.fn()
    const adopt = () => Promise.reject(new Error("404"))
    const view = editor([{ type: "paragraph" }], 1, report, adopt)

    view.pasteHTML(markup(elsewhere), new Event("paste") as ClipboardEvent)

    await vi.waitFor(() =>
      expect(report).toHaveBeenCalledWith(
        "plan.png could not be copied to this page."
      )
    )
  })

  it("leaves an image of this same page as it is", () => {
    const adopt = vi.fn()
    const view = editor([{ type: "paragraph" }], 1, vi.fn(), adopt)

    view.pasteHTML(markup(here), new Event("paste") as ClipboardEvent)

    expect(view.state.doc.child(0).attrs.fileId).toBe(id("1"))
    expect(adopt).not.toHaveBeenCalled()
  })

  it("writes on what is copied which page it comes from", () => {
    const view = editor(
      [
        { type: "image", attrs: { fileId: id("1"), name: "plan.png" } },
        { type: "paragraph" },
      ],
      2
    )

    const { dom } = view.serializeForClipboard(
      view.state.doc.slice(0, view.state.doc.child(0).nodeSize)
    )

    expect(foreignFiles(dom.innerHTML, elsewhere)).toEqual(
      new Map([[id("1"), here]])
    )
  })
})

describe("after adding a block", () => {
  it("leaves the cursor on a line of text below it, so typing never replaces it", async () => {
    const view = editor([{ type: "paragraph" }], 1)

    await insertFiles(view, [
      new File(["x"], "mockup.png", { type: "image/png" }),
    ])
    view.dispatch(view.state.tr.insertText("Caption under the image"))

    expect(types(view)).toEqual(["image", "paragraph"])
    expect(view.state.doc.child(1).textContent).toBe("Caption under the image")
  })
})
