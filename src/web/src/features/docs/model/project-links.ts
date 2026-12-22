import type { DocPageSummary } from "@/types/doc"
import type { Board, BoardCard, BoardMilestone, BoardList } from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

/** What a page can mention. A milestone is a card with a target date. */
export type MentionKind = "person" | "card" | "page"

export type LinkedCard = {
  card: BoardCard
  list: Pick<BoardList, "id" | "title" | "taskStatus">
}

/** The project as pages see it now: what their mentions and live blocks show. */
export type ProjectLinks = {
  /** Until then, mentions show the name they were written with. */
  isLoaded: boolean
  currentUserId: string | null
  members: Map<string, WorkspaceMember>
  lists: Array<LinkedCard["list"]>
  cards: Map<string, LinkedCard>
  /** Forecasts of the milestones, by card. */
  milestones: Map<string, BoardMilestone>
  pages: Map<string, DocPageSummary>
}

export const noLinks: ProjectLinks = {
  isLoaded: false,
  currentUserId: null,
  members: new Map(),
  lists: [],
  cards: new Map(),
  milestones: new Map(),
  pages: new Map(),
}

export function buildLinks({
  board,
  members,
  milestones,
  pages,
  currentUserId,
}: {
  board: Board | null
  members: WorkspaceMember[]
  milestones: BoardMilestone[]
  pages: DocPageSummary[]
  currentUserId: string | null
}): ProjectLinks {
  const lists = [...(board?.lists ?? [])].sort(
    (a, b) => a.position - b.position
  )
  return {
    isLoaded: true,
    currentUserId,
    members: new Map(members.map((member) => [member.userId, member])),
    lists: lists.map(({ id, title, taskStatus }) => ({
      id,
      title,
      taskStatus,
    })),
    cards: new Map(
      lists.flatMap((list) =>
        list.cards.map((card): [string, LinkedCard] => [
          card.id,
          { card, list },
        ])
      )
    ),
    milestones: new Map(
      milestones.map((milestone) => [milestone.cardId, milestone])
    ),
    pages: new Map(pages.map((page) => [page.id, page])),
  }
}

/** How much of a list's tile is filled: work fills up as it gets done. */
export function fillOfList({ taskStatus }: LinkedCard["list"]) {
  return taskStatus === "DONE" ? 1 : taskStatus === "IN_PROGRESS" ? 0.5 : 0
}

export function fillOf({ card, list }: LinkedCard) {
  return card.isCompleted ? 1 : Math.min(fillOfList(list), 0.5)
}

export function personName(person: {
  name: string | null
  email: string | null
}) {
  return person.name ?? person.email ?? "Member"
}

/** What a card list shows: every filter set must match. */
export type CardFilter = {
  milestoneId: string | null
  listId: string | null
  assigneeId: string | null
}

/** Every card a milestone waits for, directly or through another card. */
function cardsBehind(links: ProjectLinks, milestoneId: string) {
  const behind = new Set<string>()
  const queue = [milestoneId]
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const { cardId } of links.cards.get(id)?.card.dependencies ?? []) {
      if (cardId === milestoneId || behind.has(cardId)) continue
      behind.add(cardId)
      queue.push(cardId)
    }
  }
  return behind
}

/** The board's cards that match, in board order. */
export function cardsMatching(links: ProjectLinks, filter: CardFilter) {
  const behind = filter.milestoneId
    ? cardsBehind(links, filter.milestoneId)
    : null
  return [...links.cards.values()].filter(
    ({ card, list }) =>
      (!behind || behind.has(card.id)) &&
      (!filter.listId || list.id === filter.listId) &&
      (!filter.assigneeId ||
        card.assignees.some(({ userId }) => userId === filter.assigneeId))
  )
}
