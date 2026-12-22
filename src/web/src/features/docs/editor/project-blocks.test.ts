import { DOMParser, DOMSerializer } from "prosemirror-model"
import { EditorState, TextSelection } from "prosemirror-state"
import { describe, expect, it } from "vitest"

import {
  docBlocks,
  docMarkdown,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import { mentionQuery } from "@/features/docs/editor/menu-queries"
import type { DocContent } from "@/types/doc"

const cardId = "3f0c1f0e-6f0a-4a53-9d2b-0c5e4b1a7d11"
const personId = "7a1d9c52-0b7e-4c1c-8f3a-5d2e6b9f0c22"
const card = `[Checkout](coordina:card/${cardId})`

const read = (markdown: string) =>
  (docMarkdown.parse(markdown).toJSON() as DocContent).content ?? []
const rewrite = (markdown: string) =>
  docMarkdown.serialize(docMarkdown.parse(markdown))

const mentionOfCard = {
  type: "mention",
  attrs: { kind: "card", id: cardId, label: "Checkout" },
}

describe("the project in Markdown", () => {
  it("reads a mention, a card list and a decision", () => {
    const [text, list, decision] = read(
      [
        `Ship ${card} first`,
        `[Cards](coordina:cards?assignee=${personId})`,
        `> [!DECISION] 2027-03-04 [Sam](coordina:person/${personId})\n>\n> ${card} waits.`,
      ].join("\n\n")
    )

    expect(text.content?.[1]).toEqual(mentionOfCard)
    expect(list).toMatchObject({
      type: "cardList",
      attrs: { milestoneId: null, listId: null, assigneeId: personId },
    })
    expect(decision).toMatchObject({
      type: "decision",
      attrs: { date: "2027-03-04", authorId: personId, authorName: "Sam" },
    })
    expect(decision.content?.[0].content?.[0]).toEqual(mentionOfCard)
  })

  it("writes back what it reads", () => {
    const markdown = [
      `Ship ${card} with [Sam](coordina:person/${personId}).`,
      `[Cards](coordina:cards?milestone=${cardId}&assignee=${personId})`,
      "[Cards](coordina:cards)",
      `> [!DECISION] 2027-03-04 [Sam](coordina:person/${personId})\n>\n> Cards only.\n>\n> No cash.`,
      "> [!DECISION]\n>\n> Without a date.",
    ].join("\n\n")

    expect(rewrite(markdown)).toBe(markdown)
  })

  it("keeps a mention in a table cell", () => {
    const table = `| Card | Owner |\n| --- | --- |\n| ${card} | Sam |`

    expect(rewrite(table)).toContain(card)
    expect(JSON.stringify(read(table))).toContain('"type":"mention"')
  })

  it("keeps a name with Markdown characters in it", () => {
    const name = "Fix [cart] *now*"
    const doc = docSchema.nodeFromJSON({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "mention", attrs: { ...mentionOfCard.attrs, label: name } },
          ],
        },
      ],
    })

    expect(read(docMarkdown.serialize(doc))[0].content?.[0].attrs?.label).toBe(
      name
    )
  })

  it("drops a decision's date when no such day exists", () => {
    for (const date of ["2027-02-31", "2027-13-01"])
      expect(read(`> [!DECISION] ${date}\n>\n> Cards.`)[0].attrs?.date).toBe(
        null
      )
  })

  it("never makes a link or a mention of an address that names nothing", () => {
    for (const href of [
      "coordina:card/1",
      "coordina:team/x",
      `coordina:card/${cardId}/../x`,
    ])
      expect(JSON.stringify(read(`[here](${href})`))).not.toMatch(
        /"mention"|"link"/
      )
  })
})

describe("the project in HTML", () => {
  const parse = (html: string) => {
    const dom = document.createElement("div")
    dom.innerHTML = html
    return DOMParser.fromSchema(docSchema).parse(dom)
  }

  it("survives copying and pasting", () => {
    const doc = docSchema.nodeFromJSON({
      type: "doc",
      content: [
        {
          type: "decision",
          attrs: { date: "2027-03-04", authorId: personId, authorName: "Sam" },
          content: [{ type: "paragraph", content: [mentionOfCard] }],
        },
        {
          type: "cardList",
          attrs: { milestoneId: cardId, listId: null, assigneeId: null },
        },
      ],
    })
    const dom = document.createElement("div")
    dom.append(
      DOMSerializer.fromSchema(docSchema).serializeFragment(doc.content)
    )

    expect(parse(dom.innerHTML).toJSON()).toEqual(doc.toJSON())
  })

  it("does not keep the title of a mentioned page", () => {
    const doc = parse(
      `<p><span data-type="mention" data-kind="page" data-id="${cardId}">Salaries</span></p>`
    )
    expect(JSON.stringify(doc.toJSON())).not.toContain("Salaries")
    expect(doc.firstChild?.firstChild?.type.name).toBe("mention")
  })

  it("reads a mention that names nothing as its text", () => {
    const doc = parse(
      '<p><span data-type="mention" data-kind="card" data-id="1">Checkout</span></p>'
    )
    expect(doc.textContent).toBe("Checkout")
    expect(JSON.stringify(doc.toJSON())).not.toContain('"mention"')
  })
})

describe("the @ menu", () => {
  const queryAfter = (text: string) => {
    const state = EditorState.create({
      doc: docSchema.nodeFromJSON({
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
      }),
      plugins: [mentionQuery.plugin({ current: null })],
    })
    const end = state.apply(
      state.tr.setSelection(TextSelection.create(state.doc, text.length + 1))
    )
    return mentionQuery.of(end)?.query ?? null
  }

  it("opens at the start of a word and follows a name of several words", () => {
    expect(queryAfter("@")).toBe("")
    expect(queryAfter("ask @Élodie Mar")).toBe("Élodie Mar")
    expect(queryAfter("(@sam")).toBe("sam")
  })

  it("stays closed in an email address and after two spaces", () => {
    expect(queryAfter("write to sam@coordina")).toBeNull()
    expect(queryAfter("@sam  then")).toBeNull()
  })

  it("is offered as a block too", () => {
    expect(docBlocks.map((block) => block.id)).toEqual(
      expect.arrayContaining(["mention", "card-list", "decision"])
    )
  })
})
