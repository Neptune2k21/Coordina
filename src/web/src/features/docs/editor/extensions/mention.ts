import { At } from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"
import type { EditorState } from "prosemirror-state"

import {
  isEntityId,
  isMentionKind,
  mentionHref,
} from "@/features/docs/editor/entity-links"
import type { DocExtension } from "@/features/docs/editor/extension"
import {
  landing,
  linksOf,
  ReactNodeView,
} from "@/features/docs/editor/project-context"
import {
  personName,
  type MentionKind,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { titleOf } from "@/features/docs/model/doc-tree"

/** The name to write for a mention: its target's name now, or the one it was written with. */
export function mentionLabel(node: Node, links: ProjectLinks) {
  const id = String(node.attrs.id)
  const card = links.cards.get(id)?.card
  const member = links.members.get(id)
  const page = links.pages.get(id)
  return (
    card?.title ??
    (member ? personName(member) : undefined) ??
    (page ? titleOf(page) : undefined) ??
    (String(node.attrs.label) || "a page")
  )
}

/** A mention node; a page's title stays out of it, since not every reader may know it. */
export function createMention(
  state: EditorState,
  kind: MentionKind,
  id: string,
  label: string
) {
  return landing(
    state.schema.nodes.mention.create({
      kind,
      id,
      label: kind === "page" ? "" : label,
    })
  )
}

/** Copies a document with every mention under its target's name now. */
export function withLiveNames(state: EditorState, node: Node): Node {
  if (node.type.name === "mention")
    return node.type.create({
      ...node.attrs,
      label: mentionLabel(node, linksOf(state)),
    })
  if (node.isLeaf) return node
  const children: Node[] = []
  node.forEach((child) => children.push(withLiveNames(state, child)))
  return node.type.create(node.attrs, children, node.marks)
}

/** People, cards, milestones and pages named in the text with `@`, shown as they are now. */
export const mention: DocExtension = {
  name: "mention",
  nodes: {
    mention: {
      group: "inline",
      inline: true,
      atom: true,
      attrs: {
        kind: { validate: "string" },
        id: { validate: "string" },
        label: { default: "", validate: "string" },
      },
      leafText: (node) => String(node.attrs.label) || "a page",
      parseDOM: [
        {
          tag: "span[data-type=mention]",
          getAttrs: (dom) => {
            const { kind, id } = dom.dataset
            return (
              isMentionKind(kind) &&
              isEntityId(id) && {
                kind,
                id,
                label: kind === "page" ? "" : (dom.textContent ?? ""),
              }
            )
          },
        },
      ],
      toDOM: (node) => [
        "span",
        {
          "data-type": "mention",
          "data-kind": String(node.attrs.kind),
          "data-id": String(node.attrs.id),
        },
        String(node.attrs.label) || "a page",
      ],
    },
  },
  nodeViews: () => ({
    mention: (node, view, getPos) => {
      const dom = document.createElement("span")
      dom.dataset.type = "mention"
      return new ReactNodeView(node, view, getPos, {
        dom,
        host: dom,
        fallback: String(node.attrs.label) || "a page",
      })
    },
  }),
  blocks: () => [
    {
      id: "mention",
      label: "Mention",
      description: "A person, card, milestone or page.",
      icon: At,
      keywords: "at person people card milestone page link reference",
      shortcut: "@",
      // Typing @ is what opens the menu, so this types it.
      apply: (view) => {
        const { $from } = view.state.selection
        const before = $from.nodeBefore
        const needsSpace = before?.isText === true && !/\s$/.test(before.text!)
        view.dispatch(view.state.tr.insertText(needsSpace ? " @" : "@"))
        view.focus()
      },
      isActive: () => false,
    },
  ],
  markdown: {
    nodes: {
      mention: (state, node) =>
        state.write(
          `[${state.esc(String(node.attrs.label) || "a page")}](${mentionHref(
            node.attrs.kind as MentionKind,
            String(node.attrs.id)
          )})`
        ),
    },
  },
}
