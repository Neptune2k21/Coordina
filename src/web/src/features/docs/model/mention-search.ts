import {
  personName,
  type LinkedCard,
  type MentionKind,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { titleOf } from "@/features/docs/model/doc-tree"
import { holdsWords, plain } from "@/lib/text-match"

export type MentionCandidate = {
  kind: MentionKind
  id: string
  label: string
  /** A second line that tells two of the same name apart. */
  detail: string
  /** A card's identifier, which finds it too. */
  identifier?: string
}

export type MentionSection = {
  title: "People" | "Milestones" | "Cards" | "Pages"
  candidates: MentionCandidate[]
}

const limit = 5

/** Those holding every word typed, the names starting with the first word before the others. */
function best(candidates: MentionCandidate[], query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return candidates.slice(0, limit)

  const typed = plain(query).trim()
  const rank = (candidate: MentionCandidate) => {
    if (plain(candidate.identifier ?? "") === typed) return -1
    const label = plain(candidate.label)
    return label.startsWith(words[0])
      ? 0
      : label.includes(` ${words[0]}`)
        ? 1
        : 2
  }
  return candidates
    .filter((candidate) =>
      holdsWords(
        `${candidate.label} ${candidate.detail} ${candidate.identifier ?? ""}`,
        query
      )
    )
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit)
}

const cardCandidate = ({ card, list }: LinkedCard): MentionCandidate => ({
  kind: "card",
  id: card.id,
  label: card.title,
  detail: list.title,
  identifier: card.identifier,
})

/** What `@query` can mention, by kind; kinds without a match are left out. */
export function searchMentions(
  links: ProjectLinks,
  query: string,
  currentPageId: string
): MentionSection[] {
  // Open cards first: they are what people write about.
  const cards = [...links.cards.values()].sort(
    (a, b) => Number(a.card.isCompleted) - Number(b.card.isCompleted)
  )
  const sections: MentionSection[] = [
    {
      title: "People",
      candidates: [...links.members.values()].map((member) => ({
        kind: "person",
        id: member.userId,
        label: personName(member),
        detail: member.name ? (member.email ?? "") : "",
      })),
    },
    {
      title: "Milestones",
      candidates: cards
        .filter(({ card }) => card.milestoneDate)
        .map(cardCandidate),
    },
    {
      title: "Cards",
      candidates: cards
        .filter(({ card }) => !card.milestoneDate)
        .map(cardCandidate),
    },
    {
      title: "Pages",
      candidates: [...links.pages.values()]
        .filter((page) => page.kind === "PAGE" && page.id !== currentPageId)
        .map((page) => ({
          kind: "page",
          id: page.id,
          label: titleOf(page),
          detail: "",
        })),
    },
  ]

  return sections
    .map((section) => ({
      ...section,
      candidates: best(section.candidates, query),
    }))
    .filter((section) => section.candidates.length > 0)
}
