import { CaretCircleRight } from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"
import type { NodeView } from "prosemirror-view"

import { isInside, wrapInto } from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

/**
 * A toggle: its first line stays visible, the rest folds under it. Whether it
 * is open belongs to the reader, not the document, so folding saves nothing;
 * a toggle with something inside starts folded, an empty one open.
 */
class ToggleView implements NodeView {
  dom: HTMLElement
  contentDOM: HTMLElement
  private button: HTMLButtonElement
  private node: Node

  constructor(node: Node) {
    this.node = node
    this.dom = document.createElement("div")
    this.dom.dataset.type = "toggle"
    this.button = document.createElement("button")
    this.button.type = "button"
    this.button.contentEditable = "false"
    this.button.className = "doc-toggle-button"
    this.button.addEventListener("mousedown", (event) => event.preventDefault())
    this.button.addEventListener("click", () =>
      this.setOpen(this.dom.dataset.open !== "true")
    )
    this.contentDOM = document.createElement("div")
    this.contentDOM.className = "doc-toggle-body"
    this.dom.append(this.button, this.contentDOM)
    this.setOpen(node.childCount < 2 || node.lastChild?.content.size === 0)
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false
    this.node = node
    return true
  }

  stopEvent(event: Event) {
    return this.button.contains(event.target as globalThis.Node)
  }

  ignoreMutation(mutation: MutationRecord | { type: "selection" }) {
    return (
      mutation.type !== "selection" &&
      (mutation.target === this.dom || this.button.contains(mutation.target))
    )
  }

  private setOpen(isOpen: boolean) {
    this.dom.dataset.open = String(isOpen)
    this.button.setAttribute("aria-expanded", String(isOpen))
    this.button.setAttribute("aria-label", isOpen ? "Fold" : "Unfold")
  }
}

/** Toggles: a line that folds what is under it. */
export const toggle: DocExtension = {
  name: "toggle",
  nodes: {
    toggle: {
      group: "block",
      content: "paragraph block*",
      defining: true,
      parseDOM: [{ tag: "div[data-type=toggle]" }],
      toDOM: () => ["div", { "data-type": "toggle" }, 0],
    },
  },
  nodeViews: () => ({ toggle: (node) => new ToggleView(node) }),
  blocks: (schema) => [
    {
      id: "toggle",
      label: "Toggle",
      description: "A line that folds what is under it.",
      icon: CaretCircleRight,
      keywords: "collapse fold details accordion",
      apply: (view) => wrapInto(view, schema.nodes.toggle),
      isActive: (state) => isInside(state, schema.nodes.toggle),
    },
  ],
  markdown: {
    nodes: { toggle: (state, node) => state.renderContent(node) },
  },
}
