import type { EditorView } from "prosemirror-view"

import {
  blockOfPassage,
  type DocPassage,
} from "@/features/docs/model/doc-passage"
import { easeOut } from "@/lib/motion"

/** Brings the block a search found into view, unfolding what hides it, and lights it up for a moment. */
export function showPassage(view: EditorView, passage: DocPassage) {
  const blocks: Array<{ text: string; position: number }> = []
  view.state.doc.descendants((node, position) => {
    if (node.isTextblock) blocks.push({ text: node.textContent, position })
  })
  const index = blockOfPassage(
    blocks.map((block) => block.text),
    passage
  )
  if (index < 0) return
  const element = view.nodeDOM(blocks[index].position)
  if (!(element instanceof HTMLElement)) return

  unfold(element)
  element.scrollIntoView({ block: "center" })
  element.animate?.(
    [
      {
        backgroundColor: "var(--moss-soft)",
        boxShadow: "0 0 0 6px var(--moss-soft)",
        borderRadius: "4px",
      },
      {
        backgroundColor: "var(--moss-soft)",
        boxShadow: "0 0 0 6px var(--moss-soft)",
        borderRadius: "4px",
        offset: 0.55,
      },
      {
        backgroundColor: "transparent",
        boxShadow: "0 0 0 6px transparent",
        borderRadius: "4px",
      },
    ],
    { duration: 2200, easing: easeOut }
  )
}

function unfold(element: HTMLElement) {
  for (
    let toggle = element.closest<HTMLElement>("[data-type=toggle]");
    toggle;
    toggle =
      toggle.parentElement?.closest<HTMLElement>("[data-type=toggle]") ?? null
  ) {
    const isTitle = toggle.querySelector(".doc-toggle-body > *") === element
    if (toggle.dataset.open === "false" && !isTitle)
      toggle.querySelector<HTMLElement>(".doc-toggle-button")?.click()
  }
}
