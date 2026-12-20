import type { Icon } from "@phosphor-icons/react"
import type { InputRule } from "prosemirror-inputrules"
import type {
  MarkdownSerializer,
  MarkdownSerializerState,
  ParseSpec,
} from "prosemirror-markdown"
import type { MarkSpec, Node, NodeSpec, Schema } from "prosemirror-model"
import type { Command, EditorState, Plugin } from "prosemirror-state"
import type { EditorView, NodeViewConstructor } from "prosemirror-view"

/** A kind of block people can insert or turn a block into, from the menus. */
export type DocBlock = {
  id: string
  label: string
  description: string
  icon: Icon
  /** More words the `/` menu finds it by. */
  keywords: string
  /** Typed shortcut shown beside it, if any. */
  shortcut?: string
  /** Makes the block under the cursor this kind, keeping its text where it can. */
  apply: (view: EditorView) => void
  /** Whether the block under the cursor already is this kind. */
  isActive: (state: EditorState) => boolean
}

/** How a mark opens and closes in Markdown. */
export type MarkSerializerSpec = ConstructorParameters<
  typeof MarkdownSerializer
>[1][string]

/** How a block or mark reads from Markdown and writes to it. */
export type DocMarkdown = {
  /** markdown-it token names and what they become. */
  tokens?: Record<string, ParseSpec>
  nodes?: Record<
    string,
    (
      state: MarkdownSerializerState,
      node: Node,
      parent: Node,
      index: number
    ) => void
  >
  marks?: Record<string, MarkSerializerSpec>
}

/**
 * One piece of the editor, usually one block or mark: its schema, how it
 * shows, how it is typed, how the menus offer it, and its Markdown. The
 * editor is the sum of its extensions, so a block is added or changed in one
 * file.
 */
export type DocExtension = {
  name: string
  nodes?: Record<string, NodeSpec>
  marks?: Record<string, MarkSpec>
  /** Markdown-like shortcuts typed at the start of a block or around text. */
  inputRules?: (schema: Schema) => InputRule[]
  keymap?: (schema: Schema) => Record<string, Command>
  nodeViews?: (schema: Schema) => Record<string, NodeViewConstructor>
  plugins?: (schema: Schema) => Plugin[]
  blocks?: (schema: Schema) => DocBlock[]
  markdown?: DocMarkdown
}
