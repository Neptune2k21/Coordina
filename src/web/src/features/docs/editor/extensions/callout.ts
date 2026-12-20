import {
  CheckCircle,
  Info,
  Lightbulb,
  Warning,
  WarningOctagon,
  type Icon,
} from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"
import type { EditorView, NodeView } from "prosemirror-view"
import { createElement } from "react"
import { createRoot, type Root } from "react-dom/client"

import { isInside, wrapInto } from "@/features/docs/editor/block-commands"
import type { DocExtension } from "@/features/docs/editor/extension"

export type CalloutTone = "info" | "tip" | "success" | "warning" | "danger"

export const calloutTones: Array<{
  tone: CalloutTone
  label: string
  icon: Icon
  alert: string
}> = [
  { tone: "info", label: "Note", icon: Info, alert: "NOTE" },
  { tone: "tip", label: "Tip", icon: Lightbulb, alert: "TIP" },
  { tone: "success", label: "Done", icon: CheckCircle, alert: "IMPORTANT" },
  { tone: "warning", label: "Warning", icon: Warning, alert: "WARNING" },
  { tone: "danger", label: "Danger", icon: WarningOctagon, alert: "CAUTION" },
]

const toneOf = (value: unknown) =>
  calloutTones.find((entry) => entry.tone === value) ?? calloutTones[0]

/** A highlighted box; clicking its icon moves to the next style. */
class CalloutView implements NodeView {
  dom: HTMLElement
  contentDOM: HTMLElement
  private button: HTMLButtonElement
  private icon: Root
  private node: Node

  constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
    this.node = node
    this.dom = document.createElement("div")
    this.dom.dataset.type = "callout"
    this.button = document.createElement("button")
    this.button.type = "button"
    this.button.contentEditable = "false"
    this.button.className = "doc-callout-icon"
    this.icon = createRoot(this.button)
    this.button.addEventListener("mousedown", (event) => event.preventDefault())
    this.button.addEventListener("click", () => {
      const position = getPos()
      if (position === undefined || !view.editable) return
      const index = calloutTones.indexOf(toneOf(this.node.attrs.tone))
      view.dispatch(
        view.state.tr.setNodeMarkup(position, undefined, {
          tone: calloutTones[(index + 1) % calloutTones.length].tone,
        })
      )
    })
    this.contentDOM = document.createElement("div")
    this.contentDOM.className = "doc-callout-body"
    this.dom.append(this.button, this.contentDOM)
    this.render()
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false
    this.node = node
    this.render()
    return true
  }

  destroy() {
    const icon = this.icon
    // React refuses to unmount while rendering; the editor may destroy views then.
    queueMicrotask(() => icon.unmount())
  }

  stopEvent(event: Event) {
    return this.button.contains(event.target as globalThis.Node)
  }

  ignoreMutation(mutation: MutationRecord | { type: "selection" }) {
    return (
      mutation.type !== "selection" && this.button.contains(mutation.target)
    )
  }

  private render() {
    const entry = toneOf(this.node.attrs.tone)
    this.dom.dataset.tone = entry.tone
    this.icon.render(
      createElement(entry.icon, { weight: "duotone", "aria-hidden": true })
    )
    this.button.setAttribute(
      "aria-label",
      `${entry.label} callout, change style`
    )
    this.button.title = "Change style"
  }
}

/** Callouts: a note, tip, warning or danger set apart from the text. */
export const callout: DocExtension = {
  name: "callout",
  nodes: {
    callout: {
      group: "block",
      content: "block+",
      defining: true,
      attrs: { tone: { default: "info", validate: "string" } },
      parseDOM: [
        {
          tag: "div[data-type=callout]",
          getAttrs: (dom) => ({ tone: toneOf(dom.dataset.tone).tone }),
        },
      ],
      toDOM: (node) => [
        "div",
        { "data-type": "callout", "data-tone": toneOf(node.attrs.tone).tone },
        0,
      ],
    },
  },
  nodeViews: () => ({
    callout: (node, view, getPos) => new CalloutView(node, view, getPos),
  }),
  blocks: (schema) => [
    {
      id: "callout",
      label: "Callout",
      description: "A note, tip or warning that stands out.",
      icon: Info,
      keywords: "note tip warning alert info box admonition",
      apply: (view) => wrapInto(view, schema.nodes.callout),
      isActive: (state) => isInside(state, schema.nodes.callout),
    },
  ],
  markdown: {
    nodes: {
      callout: (state, node) =>
        state.wrapBlock("> ", null, node, () => {
          state.text(`[!${toneOf(node.attrs.tone).alert}]`, false)
          state.ensureNewLine()
          state.renderContent(node)
        }),
    },
  },
}
