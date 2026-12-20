import { Plugin } from "prosemirror-state"
import { Decoration, DecorationSet } from "prosemirror-view"

import type { DocExtension } from "@/features/docs/editor/extension"

const hints: Record<string, string> = {
  heading: "Heading",
  paragraph:
    "Write something, or type # for a heading, - for a list, [] for a to-do",
}

/** A quiet hint in the empty block under the cursor, and in an empty page. */
export const placeholder: DocExtension = {
  name: "placeholder",
  plugins: () => [
    new Plugin({
      props: {
        decorations: ({ doc, selection }) => {
          const isEmptyPage =
            doc.childCount === 1 &&
            doc.firstChild!.isTextblock &&
            doc.firstChild!.content.size === 0
          const block = selection.$from.parent
          const decorations: Decoration[] = []

          doc.descendants((node, position) => {
            const isHere =
              selection.empty &&
              node === block &&
              node.isTextblock &&
              node.content.size === 0
            if (
              (isHere || (isEmptyPage && position === 0)) &&
              hints[node.type.name]
            ) {
              decorations.push(
                Decoration.node(position, position + node.nodeSize, {
                  class: "is-empty",
                  "data-placeholder": hints[node.type.name],
                })
              )
            }
            return !isHere
          })

          return DecorationSet.create(doc, decorations)
        },
      },
    }),
  ],
}
