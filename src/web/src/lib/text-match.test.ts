import { describe, expect, it } from "vitest"

import { holdsWords, matchedPart } from "@/lib/text-match"

describe("matching a name", () => {
  it("shows where a name was matched, accents or not", () => {
    const shown = (name: string, query: string) => {
      const part = matchedPart(name, query)
      return part && name.slice(...part)
    }
    expect(shown("Élodie Martin", "elo")).toBe("Élo")
    expect(shown("Refresh the checkout", "CHECK")).toBe("check")
    expect(shown("Checkout", "sam")).toBeNull()
    expect(shown("Checkout", "")).toBeNull()
  })

  it("wants every word typed, in any order", () => {
    expect(holdsWords("Écran d'accueil", "accueil ecran")).toBe(true)
    expect(holdsWords("Écran d'accueil", "accueil menu")).toBe(false)
    expect(holdsWords("Settings", " ")).toBe(true)
  })
})
