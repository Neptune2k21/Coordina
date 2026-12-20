import { CheckSquare } from "@phosphor-icons/react"
import { wrappingInputRule } from "prosemirror-inputrules"
import type { Node } from "prosemirror-model"
import {
  liftListItem,
  sinkListItem,
  splitListItem,
} from "prosemirror-schema-list"
import type { EditorView, NodeView } from "prosemirror-view"

import { isInside, turnIntoList } from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

/** A to-do item: a checkbox the reader can tick, beside its content. */
class TaskItemView implements NodeView {
  dom: HTMLLIElement
  contentDOM: HTMLDivElement
  private checkbox: HTMLInputElement
  private node: Node

  constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
    this.node = node
    this.dom = document.createElement("li")
    this.dom.dataset.type = "task-item"
    this.checkbox = document.createElement("input")
    this.checkbox.type = "checkbox"
    this.checkbox.contentEditable = "false"
    this.checkbox.setAttribute("aria-label", "Done")
    this.checkbox.addEventListener("mousedown", (event) =>
      event.preventDefault()
    )
    this.checkbox.addEventListener("click", () => {
      const position = getPos()
      if (position === undefined || !view.editable) {
        this.checkbox.checked = Boolean(this.node.attrs.checked)
        return
      }
      view.dispatch(
        view.state.tr.setNodeMarkup(position, undefined, {
          ...this.node.attrs,
          checked: this.checkbox.checked,
        })
      )
    })
    this.contentDOM = document.createElement("div")
    this.dom.append(this.checkbox, this.contentDOM)
    this.render()
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false
    this.node = node
    this.render()
    return true
  }

  stopEvent(event: Event) {
    return event.target === this.checkbox
  }

  ignoreMutation(mutation: MutationRecord | { type: "selection" }) {
    return (
      mutation.type !== "selection" &&
      !this.contentDOM.contains(mutation.target)
    )
  }

  private render() {
    const checked = Boolean(this.node.attrs.checked)
    this.checkbox.checked = checked
    this.dom.dataset.checked = String(checked)
  }
}

/** Check lists, typed with `[]` or `[ ]` and a space. */
export const taskList: DocExtension = {
  name: "taskList",
  nodes: {
    taskList: {
      group: "block",
      content: "taskItem+",
      parseDOM: [{ tag: "ul[data-type=task-list]", priority: 60 }],
      toDOM: () => ["ul", { "data-type": "task-list" }, 0],
    },
    taskItem: {
      content: "paragraph block*",
      defining: true,
      attrs: { checked: { default: false, validate: "boolean" } },
      parseDOM: [
        {
          tag: "li[data-type=task-item]",
          priority: 60,
          getAttrs: (dom) => ({ checked: dom.dataset.checked === "true" }),
        },
      ],
      toDOM: (node) => [
        "li",
        {
          "data-type": "task-item",
          "data-checked": String(node.attrs.checked),
        },
        0,
      ],
    },
  },
  inputRules: (schema) => [
    wrappingInputRule(/^\s*\[( ?)\]\s$/, schema.nodes.taskList),
  ],
  keymap: (schema) => ({
    Enter: splitListItem(schema.nodes.taskItem, { checked: false }),
    Tab: sinkListItem(schema.nodes.taskItem),
    "Shift-Tab": liftListItem(schema.nodes.taskItem),
  }),
  nodeViews: () => ({
    taskItem: (node, view, getPos) => new TaskItemView(node, view, getPos),
  }),
  blocks: (schema) => [
    {
      id: "task-list",
      label: "To-do list",
      description: "Tasks to tick off.",
      icon: CheckSquare,
      keywords: "todo checklist checkbox tasks",
      shortcut: "[] ",
      apply: (view) => turnIntoList(view, schema.nodes.taskList),
      isActive: (state) => isInside(state, schema.nodes.taskList),
    },
  ],
  markdown: {
    nodes: {
      taskList: (state, node) => state.renderList(node, "  ", () => "- "),
      taskItem: (state, node) => {
        state.write(node.attrs.checked ? "[x] " : "[ ] ")
        state.renderContent(node)
      },
    },
  },
}
