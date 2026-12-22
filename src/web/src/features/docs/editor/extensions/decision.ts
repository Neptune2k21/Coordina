import { Gavel } from "@phosphor-icons/react"

import { isInside, wrapInto } from "@/features/docs/editor/block-commands"
import { isEntityId, mentionHref } from "@/features/docs/editor/entity-links"
import type { DocExtension } from "@/features/docs/editor/extension"
import { linksOf, ReactNodeView } from "@/features/docs/editor/project-context"
import { personName } from "@/features/docs/model/project-links"
import { isDateKey, todayDateKey } from "@/lib/dates"

/**
 * Something decided, when and by whom. The cards it affects are those
 * mentioned in it, and each shows the decision on the board.
 */
export const decision: DocExtension = {
  name: "decision",
  nodes: {
    decision: {
      group: "block",
      content: "paragraph+",
      defining: true,
      attrs: {
        date: { default: null },
        authorId: { default: null },
        authorName: { default: "", validate: "string" },
      },
      parseDOM: [
        {
          tag: "div[data-type=decision]",
          getAttrs: ({ dataset }) => ({
            date: isDateKey(dataset.date) ? dataset.date : null,
            authorId: isEntityId(dataset.author) ? dataset.author : null,
            authorName: dataset.authorName ?? "",
          }),
        },
      ],
      toDOM: (node) => [
        "div",
        {
          "data-type": "decision",
          "data-date": node.attrs.date as string | null,
          "data-author": node.attrs.authorId as string | null,
          "data-author-name": String(node.attrs.authorName),
        },
        0,
      ],
    },
  },
  nodeViews: () => ({
    decision: (node, view, getPos) => {
      const dom = document.createElement("div")
      dom.dataset.type = "decision"
      const host = document.createElement("div")
      const contentDOM = document.createElement("div")
      contentDOM.className = "doc-decision-body"
      dom.append(host, contentDOM)
      return new ReactNodeView(node, view, getPos, {
        dom,
        host,
        contentDOM,
        fallback: "Decision",
      })
    },
  }),
  blocks: (schema) => [
    {
      id: "decision",
      label: "Decision",
      description: "What was decided, when and by whom.",
      icon: Gavel,
      keywords: "decide choice agreed record adr",
      apply: (view) => {
        const { currentUserId, members } = linksOf(view.state)
        const author = currentUserId ? members.get(currentUserId) : undefined
        wrapInto(view, schema.nodes.decision, {
          date: todayDateKey(),
          authorId: author?.userId ?? null,
          authorName: author ? personName(author) : "",
        })
      },
      isActive: (state) => isInside(state, schema.nodes.decision),
    },
  ],
  markdown: {
    nodes: {
      decision: (state, node) =>
        state.wrapBlock("> ", null, node, () => {
          const { date, authorId, authorName } = node.attrs
          const author = isEntityId(authorId)
            ? ` [${state.esc(String(authorName) || "Member")}](${mentionHref("person", authorId)})`
            : ""
          state.write(
            `[!DECISION]${isDateKey(date) ? ` ${date}` : ""}${author}`
          )
          state.closeBlock(node)
          state.renderContent(node)
        }),
    },
  },
}
