import type {
  LinkedCard,
  ProjectLinks,
} from "@/features/docs/model/project-links"
import type { DocContent } from "@/types/doc"

function mentionedCardIds(node: DocContent, into = new Set<string>()) {
  if (node.type === "mention" && node.attrs?.kind === "card")
    into.add(String(node.attrs.id))
  node.content?.forEach((child) => mentionedCardIds(child, into))
  return into
}

/** The cards a page mentions, each once, in the order of the text; not the deleted ones. */
export function mentionedCards(
  content: DocContent | null,
  links: ProjectLinks
): LinkedCard[] {
  if (!content) return []
  return [...mentionedCardIds(content)]
    .map((id) => links.cards.get(id))
    .filter((linked) => linked !== undefined)
}
