import { DOMSerializer, type Node, type Schema } from "prosemirror-model"
import {
  Plugin,
  PluginKey,
  TextSelection,
  type EditorState,
} from "prosemirror-state"
import type { EditorView } from "prosemirror-view"

import type { DocFile } from "@/types/doc"

/** What the editor needs to add files to its page and show them. */
export type DocFiles = {
  upload: (file: File) => Promise<DocFile>
  /** Where these files live, written on what is copied from the page. */
  source: string
  /** Copies a file of another page into this one, if the user can read it there. */
  adopt: (source: string, fileId: string, name: string) => Promise<DocFile>
  /** An address the browser can show the file from, cached per file. */
  urlOf: (fileId: string) => Promise<string>
  download: (fileId: string, name: string) => Promise<void>
  /** Says something went wrong, in words a person understands. */
  report: (message: string) => void
}

/**
 * A file's name without line breaks nor the invisible characters that make it
 * read as another: a right-to-left override shows "invoice\u202efdp.exe" as
 * "invoiceexe.pdf".
 */
export function plainFileName(name: string) {
  return name
    .replace(/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "")
    .trim()
}

const filesKey = new PluginKey<DocFiles>("docFiles")

/** The page's file services, for node views and commands. */
export function filesOf(state: EditorState) {
  return filesKey.getState(state) ?? null
}

/** The block a file becomes: an image shown in the page, or a file card. */
export function nodeFor(state: EditorState, file: DocFile): Node {
  const { schema } = state
  return file.isImage
    ? schema.nodes.image.create({ fileId: file.id, name: file.name })
    : schema.nodes.file.create({
        fileId: file.id,
        name: file.name,
        size: file.size,
        contentType: file.contentType,
      })
}

/**
 * Uploads files and puts their blocks at `position` (the selection when not
 * given): in place of an empty line, or after the line the cursor is on.
 */
export async function insertFiles(
  view: EditorView,
  files: File[],
  position?: number
) {
  const services = filesOf(view.state)
  if (!services || files.length === 0) return

  for (const file of files) {
    try {
      const saved = await services.upload(file)
      if (view.isDestroyed) return
      view.dispatch(
        insertBlockTransaction(view.state, nodeFor(view.state, saved), position)
      )
      if (!saved.isReady)
        services.report(
          `${saved.name} is being checked for viruses. It opens in a few minutes.`
        )
    } catch (error) {
      services.report(
        error instanceof Error
          ? error.message
          : `${file.name} could not be added.`
      )
    }
  }
}

/**
 * Puts a block in place of the empty line at `position` (the selection when
 * not given), or after the line there, and the cursor on a line of text below
 * it, made if needed: never on the block, which typing would replace.
 */
export function insertBlockTransaction(
  state: EditorState,
  node: Node,
  position?: number
) {
  const at = Math.min(position ?? state.selection.from, state.doc.content.size)
  const $at = state.doc.resolve(at)
  const block = $at.depth > 0 ? $at.node(1) : null
  const blockStart = $at.depth > 0 ? $at.before(1) : at
  const isEmptyLine = block?.isTextblock === true && block.content.size === 0
  const insertAt =
    block && !isEmptyLine ? blockStart + block.nodeSize : blockStart
  const transaction =
    block && isEmptyLine
      ? state.tr.replaceWith(blockStart, blockStart + block.nodeSize, node)
      : state.tr.insert(insertAt, node)
  const afterNode = insertAt + node.nodeSize
  if (!transaction.doc.nodeAt(afterNode)?.isTextblock) {
    transaction.insert(afterNode, state.schema.nodes.paragraph.create())
  }
  return transaction
    .setSelection(TextSelection.create(transaction.doc, afterNode + 1))
    .scrollIntoView()
}

/** Opens the system file picker, then adds what was picked. */
export function pickFiles(view: EditorView, accept?: string) {
  const input = document.createElement("input")
  input.type = "file"
  input.multiple = true
  if (accept) input.accept = accept
  input.addEventListener(
    "change",
    () => void insertFiles(view, [...(input.files ?? [])])
  )
  input.click()
}

const mediaNames = ["image", "file"]

/** Copied markup that says which page each image and file came from. */
function clipboardSerializer(schema: Schema, source: string) {
  const nodes = DOMSerializer.nodesFromSchema(schema)
  for (const name of mediaNames) {
    const toDOM = nodes[name]
    nodes[name] = (node) => {
      const [tag, attrs, ...content] = toDOM(node) as [
        string,
        Record<string, string>,
        ...unknown[],
      ]
      return [tag, { ...attrs, "data-source": source }, ...content]
    }
  }
  return new DOMSerializer(nodes, DOMSerializer.marksFromSchema(schema))
}

/** The files in pasted markup that belong to another page, with that page. */
export function foreignFiles(html: string, source: string) {
  const pasted = new DOMParser().parseFromString(html, "text/html")
  return new Map(
    [...pasted.querySelectorAll<HTMLElement>("[data-file][data-source]")]
      .map((element): [string, string] => [
        element.dataset.file ?? "",
        element.dataset.source ?? "",
      ])
      .filter(([, from]) => from !== source)
  )
}

/**
 * Copies files pasted from another page into this one and points their blocks
 * at the copies, so they follow this page's access and outlive the other.
 */
async function adoptFiles(view: EditorView, foreign: Map<string, string>) {
  const services = filesOf(view.state)
  if (!services) return

  for (const [fileId, source] of foreign) {
    const name = nameOf(view.state.doc, fileId)
    if (name === undefined) continue
    try {
      const copy = await services.adopt(source, fileId, name)
      if (view.isDestroyed) return
      const transaction = view.state.tr.setMeta("addToHistory", false)
      view.state.doc.descendants((node, position) => {
        if (node.attrs.fileId === fileId)
          transaction.setNodeMarkup(position, undefined, {
            ...node.attrs,
            fileId: copy.id,
          })
      })
      view.dispatch(transaction)
    } catch {
      services.report(`${name || "A file"} could not be copied to this page.`)
    }
  }
}

/** The name a file goes by in the document, or undefined when it is not there. */
function nameOf(doc: Node, fileId: string) {
  const names: string[] = []
  doc.descendants((node) => {
    if (node.attrs.fileId === fileId)
      names.push(plainFileName(String(node.attrs.name)))
  })
  return names.at(0)
}

/** Gives the editor its page's files, and adds files pasted or dropped into it. */
export function docFilesPlugin(files: DocFiles, schema: Schema) {
  return new Plugin<DocFiles>({
    key: filesKey,
    state: { init: () => files, apply: (_transaction, current) => current },
    props: {
      clipboardSerializer: clipboardSerializer(schema, files.source),
      transformPastedHTML: (html, view) => {
        const foreign = foreignFiles(html, files.source)
        // Once the paste itself is in the document.
        if (foreign.size > 0)
          queueMicrotask(() => void adoptFiles(view, foreign))
        return html
      },
      handlePaste: (view, event) => {
        const pasted = [...(event.clipboardData?.files ?? [])]
        if (pasted.length === 0 || !view.editable) return false
        void insertFiles(view, pasted)
        return true
      },
      handleDrop: (view, event) => {
        const dropped = [...(event.dataTransfer?.files ?? [])]
        if (dropped.length === 0 || !view.editable) return false
        event.preventDefault()
        const at = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        })?.pos
        void insertFiles(view, dropped, at)
        return true
      },
    },
  })
}
