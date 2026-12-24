import { describe, expect, it } from "vitest"

import { blockOfPassage } from "@/features/docs/model/doc-passage"

const blocks = [
  "Refunds",
  "We refund by card within five days.",
  "Support can refund up to 100 euros, then refund by card within a month.",
  "Rien à voir",
]
const found = (...parts: string[]) =>
  parts.map((text, index) => ({ text, isMatch: index % 2 === 1 }))

describe("blockOfPassage", () => {
  it("tells apart blocks that say the same word, by what is around it", () => {
    const at = (...parts: string[]) =>
      blockOfPassage(blocks, { query: "refund", excerpt: found(...parts) })
    expect(at("We ", "refund", " by card within five days. Support can")).toBe(
      1
    )
    expect(at("five days. Support can ", "refund", " up to 100 euros")).toBe(2)
    expect(at("euros, then ", "refund", " by card within a month.")).toBe(2)
  })

  it("goes to the first block that says it when the passage marks nothing", () => {
    const excerpt = [{ text: "Rien à voir", isMatch: false }]
    expect(blockOfPassage(blocks, { query: "refunds", excerpt })).toBe(0)
    expect(blockOfPassage(blocks, { query: "a voir", excerpt })).toBe(3)
  })

  it("finds nothing when the page no longer says it", () => {
    expect(
      blockOfPassage(blocks, { query: "tax", excerpt: found("", "tax", "") })
    ).toBe(-1)
  })
})
