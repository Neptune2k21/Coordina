import { baseKeymap, chainCommands } from "prosemirror-commands"
import { dropCursor } from "prosemirror-dropcursor"
import { gapCursor } from "prosemirror-gapcursor"
import { history, redo, undo } from "prosemirror-history"
import { inputRules, undoInputRule } from "prosemirror-inputrules"
import { keymap } from "prosemirror-keymap"
import { Schema, type MarkSpec, type NodeSpec } from "prosemirror-model"
import type { Command, Plugin } from "prosemirror-state"
import type { NodeViewConstructor } from "prosemirror-view"

import type { DocExtension } from "@/features/docs/editor/extension"
import { base } from "@/features/docs/editor/extensions/base"
import {
  blockquote,
  codeBlock,
  horizontalRule,
} from "@/features/docs/editor/extensions/blocks"
import { heading } from "@/features/docs/editor/extensions/heading"
import { lists } from "@/features/docs/editor/extensions/lists"
import { marks } from "@/features/docs/editor/extensions/marks"
import { placeholder } from "@/features/docs/editor/extensions/placeholder"
import { taskList } from "@/features/docs/editor/extensions/task-list"

/**
 * The version of the document shape these extensions write. The API refuses
 * a save in another version, so it must change, with a migration, whenever a
 * stored document would read differently.
 */
export const docSchemaVersion = 1

/** In order: the first block is what a new line becomes, and earlier keys win. */
export const docExtensions: DocExtension[] = [
  base,
  heading,
  taskList,
  lists,
  blockquote,
  codeBlock,
  horizontalRule,
  marks,
  placeholder,
]

export function buildDocSchema(extensions = docExtensions) {
  const nodes: Record<string, NodeSpec> = {}
  const markSpecs: Record<string, MarkSpec> = {}

  for (const extension of extensions) {
    Object.assign(nodes, extension.nodes)
    Object.assign(markSpecs, extension.marks)
  }

  return new Schema({ nodes, marks: markSpecs })
}

export const docSchema = buildDocSchema()

/** Every extension's keys, where two extensions sharing a key try theirs in order. */
function mergedKeymap(schema: Schema, extensions: DocExtension[]) {
  const commands = new Map<string, Command[]>()

  for (const extension of extensions) {
    for (const [key, command] of Object.entries(
      extension.keymap?.(schema) ?? {}
    )) {
      commands.set(key, [...(commands.get(key) ?? []), command])
    }
  }

  return Object.fromEntries(
    [...commands].map(([key, list]) => [key, chainCommands(...list)])
  )
}

export function buildDocPlugins(
  schema = docSchema,
  extensions = docExtensions
): Plugin[] {
  return [
    inputRules({
      rules: extensions.flatMap(
        (extension) => extension.inputRules?.(schema) ?? []
      ),
    }),
    keymap({
      "Mod-z": undo,
      "Mod-Shift-z": redo,
      "Mod-y": redo,
      Backspace: undoInputRule,
    }),
    keymap(mergedKeymap(schema, extensions)),
    keymap(baseKeymap),
    history(),
    dropCursor({ class: "doc-drop-cursor" }),
    gapCursor(),
    ...extensions.flatMap((extension) => extension.plugins?.(schema) ?? []),
  ]
}

export function buildDocNodeViews(
  schema = docSchema,
  extensions = docExtensions
): Record<string, NodeViewConstructor> {
  const views: Record<string, NodeViewConstructor> = {}
  for (const extension of extensions) {
    Object.assign(views, extension.nodeViews?.(schema))
  }
  return views
}
