import type {
  CardFilter,
  MentionKind,
} from "@/features/docs/model/project-links"

/**
 * How Markdown writes what is tied to the project: a link such as
 * `[Checkout](coordina:card/{id})`. Elsewhere it reads as the name; pasted
 * back into a page it is the mention again.
 */
const id = "[\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12}"
const entityPattern = new RegExp(`^coordina:(person|card|page)/(${id})$`, "i")
const cardsPattern = /^coordina:cards(?:\?([\w=&-]*))?$/i
const idPattern = new RegExp(`^${id}$`, "i")

export const isEntityId = (value: unknown): value is string =>
  typeof value === "string" && idPattern.test(value)

export const isMentionKind = (value: unknown): value is MentionKind =>
  value === "person" || value === "card" || value === "page"

export function isEntityHref(href: string) {
  return entityPattern.test(href) || cardsPattern.test(href)
}

export function mentionHref(kind: MentionKind, targetId: string) {
  return `coordina:${kind}/${targetId}`
}

export function mentionOf(href: string) {
  const match = entityPattern.exec(href)
  return match
    ? { kind: match[1].toLowerCase() as MentionKind, id: match[2] }
    : null
}

const filterKeys = {
  milestoneId: "milestone",
  listId: "list",
  assigneeId: "assignee",
} as const

export function cardListHref(filter: CardFilter) {
  const query = new URLSearchParams()
  for (const [key, name] of Object.entries(filterKeys)) {
    const value = filter[key as keyof CardFilter]
    if (value) query.set(name, value)
  }
  return `coordina:cards${query.size > 0 ? `?${query.toString()}` : ""}`
}

export function cardFilterOf(href: string): CardFilter | null {
  const match = cardsPattern.exec(href)
  if (!match) return null
  const query = new URLSearchParams(match[1] ?? "")
  const read = (name: string) => {
    const value = query.get(name)
    return isEntityId(value) ? value : null
  }
  return {
    milestoneId: read(filterKeys.milestoneId),
    listId: read(filterKeys.listId),
    assigneeId: read(filterKeys.assigneeId),
  }
}
