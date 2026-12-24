import { describe, expect, it } from "vitest"

import {
  factOf,
  fillOfHit,
  jumpSections,
  pathOf,
  trailOf,
} from "@/features/search/model/jumps"
import { hit } from "@/features/search/model/test-hits"

const card = {
  identifier: "WEB-1",
  listTitle: "Doing",
  taskStatus: "IN_PROGRESS" as const,
  isCompleted: false,
  milestoneDate: null,
}

describe("jumps", () => {
  it("opens each kind where it lives, a milestone ahead on its forecast", () => {
    const launch = { ...card, milestoneDate: "2027-06-01" }
    expect(pathOf(hit("PROJECT", "p", "Web"))).toBe("/app/projects/web")
    expect(pathOf(hit("PAGE", "a", "Spec"))).toBe("/app/projects/web/docs/a")
    expect(pathOf(hit("CARD", "c", "Form", { card }))).toBe(
      "/app/projects/web?card=c"
    )
    expect(pathOf(hit("MILESTONE", "m", "Launch", { card: launch }))).toBe(
      "/app/projects/web?forecast=m"
    )
    expect(
      pathOf(
        hit("MILESTONE", "m", "Launch", {
          card: { ...launch, isCompleted: true },
        })
      )
    ).toBe("/app/projects/web?card=m")
  })

  it("says where a hit is", () => {
    const page = hit("PAGE", "a", "", { path: ["Specs", "Checkout"] })
    expect(trailOf(page)).toEqual(["Web", "Specs", "Checkout", "Untitled"])
    expect(factOf(page)).toBe("Checkout")
    expect(trailOf(hit("CARD", "c", "Form", { card }))).toEqual([
      "Web",
      "Doing",
      "Form",
    ])
  })

  it("fills a card's tile as it moves on", () => {
    const at = (change: Partial<typeof card>) =>
      fillOfHit(hit("CARD", "c", "Form", { card: { ...card, ...change } }))
    expect(at({})).toBe(0.5)
    expect(at({ isCompleted: true })).toBe(1)
    expect(fillOfHit(hit("PAGE", "a", "Spec"))).toBe(0)
  })

  it("puts the kind of the closest hit first, then the app's screens", () => {
    const hits = [
      hit("CARD", "c", "Settle", { card }),
      hit("PAGE", "a", "Set up"),
      hit("CARD", "d", "Reset", { card }),
    ]
    const shown = jumpSections(hits, "set", "set", null).map(
      ({ title, jumps }) => [title, jumps.map(({ name }) => name)]
    )
    expect(shown).toEqual([
      ["Cards", ["Settle", "Reset"]],
      ["Pages", ["Set up"]],
      ["Go to", ["Settings"]],
    ])
    expect(jumpSections([hits[1]], "", "", "web")[0].title).toBe("Opened last")
  })

  it("ends, in a project, with the search in the text of its pages", () => {
    const last = jumpSections([], "a & b", "a & b", "web").at(-1)
    expect(last?.jumps[0].path).toBe("/app/projects/web/docs?q=a+%26+b")
    expect(jumpSections([], "", "", "web").at(-1)?.title).toBe("Go to")
  })
})
