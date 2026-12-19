import { describe, expect, it } from "vitest"

import { cn } from "@/lib/utils"

describe("cn", () => {
  it("keeps a Feutre text size next to a color", () => {
    expect(cn("text-figure", "text-moss")).toBe("text-figure text-moss")
    expect(cn("text-title-2 text-ink", "text-caption")).toBe(
      "text-ink text-caption"
    )
  })
})
