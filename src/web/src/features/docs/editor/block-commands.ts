import { lift, setBlockType, wrapIn } from "prosemirror-commands"
import type { Attrs, NodeType } from "prosemirror-model"
import { liftListItem, wrapInList } from "prosemirror-schema-list"
import {
  NodeSelection,
  TextSelection,
  type Command,
  type EditorState,
} from "prosemirror-state"
import type { EditorView } from "prosemirror-view"

/**
 * Runs commands one after another, each on the state the previous left. They
 * dispatch separately and land in one undo step, being that close together.
 */
export function run(view: EditorView, ...commands: Command[]) {
  for (const command of commands) {
    command(view.state, view.dispatch, view)
  }
  view.focus()
}

const listItemNames = new Set(["listItem", "taskItem"])
const wrapperNames = new Set(["blockquote", "callout", "toggle", "decision"])

/** The innermost ancestor of the cursor whose type is in `names`, with its depth. */
export function ancestorOf(state: EditorState, names: Set<string>) {
  const { $from } = state.selection
  for (let depth = $from.depth; depth > 0; depth--) {
    if (names.has($from.node(depth).type.name)) {
      return { node: $from.node(depth), depth }
    }
  }
  return null
}

/** Takes the cursor's block out of every list around it. */
export function leaveLists(view: EditorView) {
  for (let guard = 0; guard < 12; guard++) {
    const item = ancestorOf(view.state, listItemNames)
    if (!item) return
    if (!liftListItem(item.node.type)(view.state, view.dispatch)) return
  }
}

/** Takes the cursor's block out of quotes, callouts, toggles and decisions around it. */
export function leaveWrappers(view: EditorView) {
  for (let guard = 0; guard < 12; guard++) {
    if (!ancestorOf(view.state, wrapperNames)) return
    if (!lift(view.state, view.dispatch)) return
  }
}

/** Turns the cursor's block into a paragraph, heading or code block. */
export function turnIntoTextblock(
  view: EditorView,
  type: NodeType,
  attrs?: Attrs
) {
  leaveLists(view)
  run(view, setBlockType(type, attrs))
}

/** Turns the cursor's block into a list of `listType`, from any other list. */
export function turnIntoList(view: EditorView, listType: NodeType) {
  leaveLists(view)
  const paragraph = view.state.schema.nodes.paragraph
  if (view.state.selection.$from.parent.type !== paragraph) {
    setBlockType(paragraph)(view.state, view.dispatch)
  }
  run(view, wrapInList(listType))
}

/** Puts the cursor's block inside a quote, callout, toggle or decision. */
export function wrapInto(view: EditorView, type: NodeType, attrs?: Attrs) {
  leaveLists(view)
  run(view, wrapIn(type, attrs))
}

/**
 * Puts a block without text, such as a divider, in place of the cursor's
 * block when it is empty, after it otherwise, and moves on to a paragraph
 * below it.
 */
export function insertLeaf(view: EditorView, type: NodeType, attrs?: Attrs) {
  const { state } = view
  const { $from } = state.selection
  const block = $from.node($from.depth)
  const before = $from.before($from.depth)
  const after = $from.after($from.depth)
  const nodes = [type.create(attrs), state.schema.nodes.paragraph.create()]
  const transaction =
    block.isTextblock && block.content.size === 0
      ? state.tr.replaceWith(before, after, nodes)
      : state.tr.insert(after, nodes)
  const paragraphAt =
    (block.isTextblock && block.content.size === 0 ? before : after) + 2

  view.dispatch(
    transaction
      .setSelection(TextSelection.create(transaction.doc, paragraphAt))
      .scrollIntoView()
  )
  view.focus()
}

/** The top-level block at a position, with where it starts. */
export function topBlockAt(state: EditorState, position: number) {
  const $position = state.doc.resolve(
    Math.min(position, state.doc.content.size)
  )
  if ($position.depth === 0) {
    const node = state.doc.nodeAt(position)
    return node ? { node, position } : null
  }
  return { node: $position.node(1), position: $position.before(1) }
}

/** Puts an empty paragraph after the top-level block at `position` and the cursor in it. */
export function insertParagraphAfter(view: EditorView, position: number) {
  const block = topBlockAt(view.state, position)
  if (!block) return
  const at = block.position + block.node.nodeSize
  const transaction = view.state.tr.insert(
    at,
    view.state.schema.nodes.paragraph.create()
  )
  view.dispatch(
    transaction
      .setSelection(TextSelection.create(transaction.doc, at + 1))
      .scrollIntoView()
  )
  view.focus()
}

/** Copies the top-level block at `position` right after it. */
export function duplicateBlock(view: EditorView, position: number) {
  const block = topBlockAt(view.state, position)
  if (!block) return
  view.dispatch(
    view.state.tr.insert(
      block.position + block.node.nodeSize,
      block.node.copy(block.node.content)
    )
  )
  view.focus()
}

/** Removes the top-level block at `position`, leaving an empty paragraph if it was the last one. */
export function deleteBlock(view: EditorView, position: number) {
  const block = topBlockAt(view.state, position)
  if (!block) return
  const transaction = view.state.tr.delete(
    block.position,
    block.position + block.node.nodeSize
  )
  if (transaction.doc.childCount === 0) {
    transaction.insert(0, view.state.schema.nodes.paragraph.create())
  }
  view.dispatch(transaction.scrollIntoView())
  view.focus()
}

/** Selects the text of the top-level block at `position`, or the block itself when it has none. */
export function focusBlock(view: EditorView, position: number) {
  const block = topBlockAt(view.state, position)
  if (!block) return
  const selection = block.node.isTextblock
    ? TextSelection.create(
        view.state.doc,
        block.position + 1 + block.node.content.size
      )
    : block.node.isLeaf
      ? NodeSelection.create(view.state.doc, block.position)
      : TextSelection.near(view.state.doc.resolve(block.position + 1))
  view.dispatch(view.state.tr.setSelection(selection))
}

/**
 * Starts dragging the top-level block at `position`, as ProseMirror drags a
 * selected node, so dropping it anywhere in the document moves it there.
 */
export function startBlockDrag(
  view: EditorView,
  position: number,
  event: DragEvent
) {
  const selection = NodeSelection.create(view.state.doc, position)
  view.dispatch(view.state.tr.setSelection(selection))
  const slice = selection.content()
  const { dom, text } = view.serializeForClipboard(slice)
  if (event.dataTransfer) {
    event.dataTransfer.clearData()
    event.dataTransfer.setData("text/html", dom.innerHTML)
    event.dataTransfer.setData("text/plain", text)
    event.dataTransfer.effectAllowed = "move"
    const block = view.nodeDOM(position)
    if (block instanceof HTMLElement)
      event.dataTransfer.setDragImage(block, 0, 0)
  }
  view.dragging = { slice, move: true }
}

/** Whether the cursor's block is of `type`, with `attrs` when given. */
export function isBlock(state: EditorState, type: NodeType, attrs?: Attrs) {
  const parent = state.selection.$from.parent
  return (
    parent.type === type &&
    Object.entries(attrs ?? {}).every(
      ([key, value]) => parent.attrs[key] === value
    )
  )
}

/** Whether the cursor sits inside a node of `type`. */
export function isInside(state: EditorState, type: NodeType) {
  return ancestorOf(state, new Set([type.name])) !== null
}
