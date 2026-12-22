import {
  DownloadSimple,
  File as FileIcon,
  FileArchive,
  FileCsv,
  FileDoc,
  FilePdf,
  FileXls,
  Image as ImageIcon,
  type Icon,
} from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"
import type { EditorView, NodeView } from "prosemirror-view"
import { createElement } from "react"
import { createRoot, type Root } from "react-dom/client"

import {
  filesOf,
  pickFiles,
  plainFileName,
} from "@/features/docs/editor/doc-files"
import type { DocExtension } from "@/features/docs/editor/extension"
import { ApiError } from "@/lib/api"

/** An image of the page, loaded through the API and shown at its width or the page's. */
class ImageView implements NodeView {
  dom: HTMLElement
  private image: HTMLImageElement
  private toggle: HTMLButtonElement
  private node: Node

  constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
    this.node = node
    this.dom = document.createElement("figure")
    this.dom.dataset.type = "image"
    this.dom.dataset.state = "loading"
    this.image = document.createElement("img")
    this.image.draggable = false
    this.toggle = document.createElement("button")
    this.toggle.type = "button"
    this.toggle.className = "doc-image-width"
    this.toggle.contentEditable = "false"
    this.toggle.addEventListener("mousedown", (event) => event.preventDefault())
    this.toggle.addEventListener("click", () => {
      const position = getPos()
      if (position === undefined || !view.editable) return
      view.dispatch(
        view.state.tr.setNodeMarkup(position, undefined, {
          ...this.node.attrs,
          width: this.node.attrs.width === "wide" ? "normal" : "wide",
        })
      )
    })
    this.dom.append(this.image, this.toggle)
    this.render()

    const services = filesOf(view.state)
    void services
      ?.urlOf(String(node.attrs.fileId))
      .then((url) => {
        this.image.src = url
        this.dom.dataset.state = "ready"
      })
      .catch((error: unknown) => {
        this.dom.dataset.state = "missing"
        this.dom.dataset.reason =
          error instanceof ApiError && error.status === 409
            ? error.message
            : "This image could not be loaded."
      })
  }

  update(node: Node) {
    if (
      node.type !== this.node.type ||
      node.attrs.fileId !== this.node.attrs.fileId
    )
      return false
    this.node = node
    this.render()
    return true
  }

  stopEvent(event: Event) {
    return event.target === this.toggle
  }

  ignoreMutation() {
    return true
  }

  private render() {
    const isWide = this.node.attrs.width === "wide"
    this.dom.dataset.width = isWide ? "wide" : "normal"
    this.image.alt = String(this.node.attrs.name)
    this.toggle.textContent = isWide ? "Fit to text" : "Full width"
  }
}

function iconOf(contentType: string, name: string): Icon {
  const extension = name.split(".").pop()?.toLowerCase() ?? ""
  if (contentType === "application/pdf" || extension === "pdf") return FilePdf
  if (["csv"].includes(extension)) return FileCsv
  if (["xls", "xlsx", "ods"].includes(extension)) return FileXls
  if (["doc", "docx", "odt", "rtf"].includes(extension)) return FileDoc
  if (["zip", "gz", "tar", "7z", "rar"].includes(extension)) return FileArchive
  return FileIcon
}

function sizeOf(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** A file of the page as a card: its kind, name and size; clicking downloads it. */
class FileView implements NodeView {
  dom: HTMLElement
  private icon: Root
  private node: Node

  constructor(node: Node, view: EditorView) {
    this.node = node
    this.dom = document.createElement("div")
    this.dom.dataset.type = "file"
    this.dom.contentEditable = "false"
    const iconHost = document.createElement("span")
    iconHost.className = "doc-file-icon"
    this.icon = createRoot(iconHost)
    const text = document.createElement("span")
    text.className = "doc-file-text"
    const name = document.createElement("span")
    name.className = "doc-file-name"
    const meta = document.createElement("span")
    meta.className = "doc-file-meta"
    text.append(name, meta)
    const download = document.createElement("button")
    download.type = "button"
    download.className = "doc-file-download"
    download.setAttribute("aria-label", "Download")
    download.title = "Download"
    const downloadIcon = createRoot(download)
    downloadIcon.render(createElement(DownloadSimple, { "aria-hidden": true }))
    download.addEventListener("click", () => {
      void filesOf(view.state)?.download(
        String(this.node.attrs.fileId),
        plainFileName(String(this.node.attrs.name))
      )
    })
    this.dom.append(iconHost, text, download)
    this.render(name, meta)
  }

  update(node: Node) {
    if (
      node.type !== this.node.type ||
      node.attrs.fileId !== this.node.attrs.fileId
    )
      return false
    this.node = node
    return true
  }

  ignoreMutation() {
    return true
  }

  stopEvent(event: Event) {
    return event.type === "click"
  }

  destroy() {
    const icon = this.icon
    queueMicrotask(() => icon.unmount())
  }

  private render(name: HTMLElement, meta: HTMLElement) {
    const fileName = plainFileName(String(this.node.attrs.name))
    name.textContent = fileName
    meta.textContent = sizeOf(Number(this.node.attrs.size))
    this.icon.render(
      createElement(iconOf(String(this.node.attrs.contentType), fileName), {
        weight: "duotone",
        "aria-hidden": true,
      })
    )
  }
}

/** Pasted markup can carry anything where a file's id goes. */
const isFileId = (value: string | undefined) =>
  /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value ?? "")

/** Images shown in the page and files attached to it, stored with the page. */
export const media: DocExtension = {
  name: "media",
  nodes: {
    image: {
      group: "block",
      atom: true,
      draggable: true,
      attrs: {
        fileId: { validate: "string" },
        name: { default: "" },
        width: { default: "normal" },
      },
      parseDOM: [
        {
          tag: "figure[data-type=image][data-file]",
          getAttrs: (dom) =>
            isFileId(dom.dataset.file) && {
              fileId: dom.dataset.file,
              name: dom.querySelector("img")?.alt ?? "",
            },
        },
      ],
      toDOM: (node) => [
        "figure",
        { "data-type": "image", "data-file": String(node.attrs.fileId) },
        ["img", { alt: String(node.attrs.name) }],
      ],
    },
    file: {
      group: "block",
      atom: true,
      draggable: true,
      attrs: {
        fileId: { validate: "string" },
        name: { default: "" },
        size: { default: 0 },
        contentType: { default: "application/octet-stream" },
      },
      parseDOM: [
        {
          tag: "div[data-type=file][data-file]",
          getAttrs: (dom) =>
            isFileId(dom.dataset.file) && {
              fileId: dom.dataset.file,
              name: plainFileName(dom.textContent ?? ""),
            },
        },
      ],
      toDOM: (node) => [
        "div",
        { "data-type": "file", "data-file": String(node.attrs.fileId) },
        String(node.attrs.name),
      ],
    },
  },
  nodeViews: () => ({
    image: (node, view, getPos) => new ImageView(node, view, getPos),
    file: (node, view) => new FileView(node, view),
  }),
  blocks: () => [
    {
      id: "image",
      label: "Image",
      description: "Upload a picture, or paste or drop one.",
      icon: ImageIcon,
      keywords: "picture photo screenshot png jpg media",
      apply: (view) =>
        pickFiles(view, "image/png,image/jpeg,image/gif,image/webp,image/avif"),
      isActive: () => false,
    },
    {
      id: "file",
      label: "File",
      description: "Attach any file to the page.",
      icon: FileIcon,
      keywords: "attachment upload pdf document",
      apply: (view) => pickFiles(view),
      isActive: () => false,
    },
  ],
  markdown: {
    nodes: {
      image: (state, node) => {
        state.write(`![${state.esc(String(node.attrs.name))}]()`)
        state.closeBlock(node)
      },
      file: (state, node) => {
        state.write(`[${state.esc(String(node.attrs.name))}]`)
        state.closeBlock(node)
      },
    },
  },
}
