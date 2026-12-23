import { describe, expect, it } from "vitest"

import { mentionedCards } from "@/features/docs/model/doc-progress"
import { searchMentions } from "@/features/docs/model/mention-search"
import {
  buildLinks,
  cardsMatching,
  type CardFilter,
} from "@/features/docs/model/project-links"
import type { DocContent, DocPageSummary } from "@/types/doc"
import type { Board, BoardCard, BoardCardDependency } from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

const card = (id: string, details: Partial<BoardCard> = {}) =>
  ({
    id,
    title: id,
    isCompleted: false,
    milestoneDate: null,
    assignees: [],
    dependencies: [],
    ...details,
  }) as unknown as BoardCard

const waitsFor = (...ids: string[]) =>
  ids.map((cardId) => ({ cardId }) as BoardCardDependency)

const assignedTo = (userId: string) =>
  [{ userId }] as unknown as BoardCard["assignees"]

const links = buildLinks({
  board: {
    lists: [
      {
        id: "done",
        title: "Done",
        taskStatus: "DONE",
        position: 1,
        cards: [card("Pay by card", { isCompleted: true })],
      },
      {
        id: "todo",
        title: "To do",
        taskStatus: "TODO",
        position: 0,
        cards: [
          card("Launch", {
            milestoneDate: "2027-03-01",
            dependencies: waitsFor("Checkout"),
          }),
          card("Checkout", {
            dependencies: waitsFor("Pay by card", "Launch"),
            assignees: assignedTo("elodie"),
          }),
          card("Refresh the checkout copy", {
            assignees: assignedTo("elodie"),
          }),
        ],
      },
    ],
  } as unknown as Board,
  members: [
    { userId: "elodie", name: "Élodie Martin", email: "e@coordina.test" },
    { userId: "sam", name: null, email: "sam@coordina.test" },
  ] as WorkspaceMember[],
  milestones: [],
  pages: [
    { id: "spec", title: "Checkout spec", kind: "PAGE" },
    { id: "folder", title: "Checkout folder", kind: "FOLDER" },
  ] as DocPageSummary[],
  currentUserId: "sam",
})

const found = (query: string, currentPageId = "") =>
  Object.fromEntries(
    searchMentions(links, query, currentPageId).map((section) => [
      section.title,
      section.candidates.map((candidate) => candidate.label),
    ])
  )

const filter = (details: Partial<CardFilter>): CardFilter => ({
  milestoneId: null,
  listId: null,
  assigneeId: null,
  ...details,
})
const titles = (details: Partial<CardFilter>) =>
  cardsMatching(links, filter(details)).map((linked) => linked.card.title)

describe("what @ finds", () => {
  it("finds a card by its identifier, the exact one first", () => {
    const numbered = {
      ...links,
      cards: new Map(
        ["WEB-12", "WEB-1"].map((identifier) => [
          identifier,
          {
            card: card(identifier, { title: `Card ${identifier}`, identifier }),
            list: links.lists[0],
          },
        ])
      ),
    }
    const [cards] = searchMentions(numbered, "web-1", "")
    expect(cards.candidates.map(({ id }) => id)).toEqual(["WEB-1", "WEB-12"])
  })

  it("looks at people, milestones, cards and pages, not folders", () => {
    expect(found("checkout")).toEqual({
      Cards: ["Checkout", "Refresh the checkout copy"],
      Pages: ["Checkout spec"],
    })
    expect(found("launch")).toEqual({ Milestones: ["Launch"] })
  })

  it("ignores accents and capitals, and shows an email when there is no name", () => {
    expect(found("elodie")).toEqual({ People: ["Élodie Martin"] })
    expect(found("sam@")).toEqual({ People: ["sam@coordina.test"] })
  })

  it("offers open cards before finished ones, and never the page itself", () => {
    expect(found("", "spec")).toEqual({
      People: ["Élodie Martin", "sam@coordina.test"],
      Milestones: ["Launch"],
      Cards: ["Checkout", "Refresh the checkout copy", "Pay by card"],
    })
  })
})

describe("a card list", () => {
  it("shows everything a milestone waits for, even through other cards or a cycle", () => {
    expect(titles({ milestoneId: "Launch" })).toEqual([
      "Checkout",
      "Pay by card",
    ])
  })

  it("keeps the cards that match every filter, in board order", () => {
    expect(titles({ listId: "todo", assigneeId: "elodie" })).toEqual([
      "Checkout",
      "Refresh the checkout copy",
    ])
    expect(titles({ milestoneId: "Launch", listId: "done" })).toEqual([
      "Pay by card",
    ])
    expect(titles({ listId: "deleted" })).toEqual([])
  })
})

describe("the cards a page mentions", () => {
  const mention = (id: string, kind = "card"): DocContent => ({
    type: "mention",
    attrs: { kind, id, label: "" },
  })
  const page = (...content: DocContent[]): DocContent => ({
    type: "doc",
    content: [{ type: "paragraph", content }],
  })

  it("come once each, without the deleted ones", () => {
    const content = page(
      mention("Pay by card"),
      mention("Checkout"),
      mention("Checkout"),
      mention("deleted"),
      mention("sam", "person")
    )
    expect(mentionedCards(content, links).map(({ card }) => card.id)).toEqual([
      "Pay by card",
      "Checkout",
    ])
  })

  it("are none when only pages or nothing is mentioned", () => {
    expect(mentionedCards(page(mention("spec", "page")), links)).toEqual([])
    expect(mentionedCards(null, links)).toEqual([])
  })
})
