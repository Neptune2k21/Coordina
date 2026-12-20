import { describe, expect, it } from "vitest"

import {
  docIconOf,
  docIcons,
  searchDocIcons,
} from "@/features/docs/model/doc-icons"

describe("page icons", () => {
  it("are Phosphor ids the API accepts", () => {
    for (const entry of docIcons) {
      expect(entry.id).toMatch(/^ph:[a-z0-9]+(-[a-z0-9]+)*$/)
    }
    expect(new Set(docIcons.map((entry) => entry.id)).size).toBe(
      docIcons.length
    )
  })

  it("include the icons of the API's templates", () => {
    for (const id of [
      "ph:blueprint",
      "ph:notepad",
      "ph:scales",
      "ph:signpost",
    ]) {
      expect(docIconOf(id)).toBeDefined()
    }
  })

  it("are found by any of their words", () => {
    expect(searchDocIcons("launch").map((entry) => entry.id)).toContain(
      "ph:rocket-launch"
    )
    expect(searchDocIcons("legal policy").map((entry) => entry.id)).toEqual([
      "ph:gavel",
    ])
    expect(searchDocIcons("  ")).toHaveLength(docIcons.length)
  })
})
