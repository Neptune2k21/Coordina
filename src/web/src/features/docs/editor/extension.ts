import type { InputRule } from "prosemirror-inputrules"
import type { MarkSpec, NodeSpec, Schema } from "prosemirror-model"
import type { Command, Plugin } from "prosemirror-state"
import type { NodeViewConstructor } from "prosemirror-view"

/**
 * One piece of the editor, usually one block or mark: its schema, how it
 * shows, and how it is typed. The editor is the sum of its extensions, so a
 * block is added or changed in one file.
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
}
