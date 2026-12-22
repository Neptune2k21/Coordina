import { Cards } from "@phosphor-icons/react"
import type { Node } from "prosemirror-model"

import { insertLeaf } from "@/features/docs/editor/block-commands"
import { cardListHref, isEntityId } from "@/features/docs/editor/entity-links"
import type { DocExtension } from "@/features/docs/editor/extension"
import { ReactNodeView } from "@/features/docs/editor/project-context"
import type { CardFilter } from "@/features/docs/model/project-links"

export function filterOf(node: Node): CardFilter {
  const read = (name: string) =>
    isEntityId(node.attrs[name]) ? String(node.attrs[name]) : null
  return {
    milestoneId: read("milestoneId"),
    listId: read("listId"),
    assigneeId: read("assigneeId"),
  }
}

const orNull = (value: string | undefined) => (isEntityId(value) ? value : null)

/** Cards of the board picked by milestone, list or assignee, always as they are now. */
export const cardList: DocExtension = {
  name: "cardList",
  nodes: {
    cardList: {
      group: "block",
      atom: true,
      draggable: true,
      attrs: {
        milestoneId: { default: null },
        listId: { default: null },
        assigneeId: { default: null },
      },
      parseDOM: [
        {
          tag: "div[data-type=card-list]",
          getAttrs: ({ dataset }) => ({
            milestoneId: orNull(dataset.milestone),
            listId: orNull(dataset.list),
            assigneeId: orNull(dataset.assignee),
          }),
        },
      ],
      toDOM: (node) => {
        const filter = filterOf(node)
        return [
          "div",
          {
            "data-type": "card-list",
            "data-milestone": filter.milestoneId,
            "data-list": filter.listId,
            "data-assignee": filter.assigneeId,
          },
          "Cards",
        ]
      },
    },
  },
  nodeViews: () => ({
    cardList: (node, view, getPos) => {
      const dom = document.createElement("div")
      dom.dataset.type = "card-list"
      return new ReactNodeView(node, view, getPos, {
        dom,
        host: dom,
        fallback: "Cards",
      })
    },
  }),
  blocks: (schema) => [
    {
      id: "card-list",
      label: "Card list",
      description: "Cards from the board, always up to date.",
      icon: Cards,
      keywords: "board milestone list assignee live tasks work",
      apply: (view) => insertLeaf(view, schema.nodes.cardList),
      isActive: () => false,
    },
  ],
  markdown: {
    nodes: {
      cardList: (state, node) => {
        state.write(`[Cards](${cardListHref(filterOf(node))})`)
        state.closeBlock(node)
      },
    },
  },
}
