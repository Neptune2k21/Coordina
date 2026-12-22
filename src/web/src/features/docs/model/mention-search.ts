import {
  personName,
  type LinkedCard,
  type MentionKind,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { titleOf } from "@/features/docs/model/doc-tree"

export type MentionCandidate = {
  kind: MentionKind
  id: string
  label: string
  /** A second line that tells two of the same name apart. */
  detail: string
}

export type MentionSection = {
  title: "People" | "Milestones" | "Cards" | "Pages"
  candidates: MentionCandidate[]
}

const limit = 5

/** Without accents or capitals, so "elodie" finds "Élodie". */
function plain(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

/** Where the first word typed is in a name, to show why it was found. */
export function matchedPart(name: string, query: string) {
  const word = plain(query).split(/\s+/).find(Boolean)
  if (!word) return null
  // Accents are dropped letter by letter, so positions stay those of the name.
  const letters = [...name]
  const starts = letters.map(
    (_, index) => letters.slice(0, index).join("").length
  )
  const text = letters.map((letter) => plain(letter))
  for (let from = 0; from < text.length; from++) {
    let found = ""
    for (let to = from; to < text.length && found.length < word.length; to++) {
      found += text[to]
      if (found === word) return [starts[from], starts[to] + letters[to].length]
    }
  }
  return null
}

/** Those holding every word typed, the names starting with the first word before the others. */
function best(candidates: MentionCandidate[], query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return candidates.slice(0, limit)

  const rank = (candidate: MentionCandidate) => {
    const label = plain(candidate.label)
    return label.startsWith(words[0])
      ? 0
      : label.includes(` ${words[0]}`)
        ? 1
        : 2
  }
  return candidates
    .filter((candidate) => {
      const text = plain(`${candidate.label} ${candidate.detail}`)
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit)
}

const cardCandidate = ({ card, list }: LinkedCard): MentionCandidate => ({
  kind: "card",
  id: card.id,
  label: card.title,
  detail: list.title,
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
