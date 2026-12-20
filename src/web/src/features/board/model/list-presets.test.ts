import { describe, expect, it } from "vitest"

import {
  cleanListTitles,
  maxStartingLists,
  presetLists,
} from "@/features/board/model/list-presets"

describe("list presets", () => {
  it("names lists only, starting from Simple", () => {
    expect(presetLists("simple")).toEqual(["To do", "Doing", "Done"])
  })

  it("trims, drops blanks and duplicates regardless of case, and caps the count", () => {
    expect(cleanListTitles([" To do ", "", "to do", "Done"])).toEqual([
      "To do",
      "Done",
    ])
    expect(
      cleanListTitles(Array.from({ length: 20 }, (_, i) => `List ${i}`))
    ).toHaveLength(maxStartingLists)
  })
})
