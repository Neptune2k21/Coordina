import { describe, expect, it } from "vitest"

import { canTurnInto, menuEntries } from "@/features/docs/editor/block-groups"

const labels = (entries: ReturnType<typeof menuEntries>) =>
  entries.map((entry) =>
    entry.kind === "block"
      ? entry.block.id
      : `${entry.group.id}: ${entry.group.blocks.map((block) => block.id).join(", ")}`
  )

describe("the block menus", () => {
  it("gather related blocks in groups, each where its first block would be", () => {
    expect(labels(menuEntries())).toEqual([
      "text",
      "headings: heading-1, heading-2, heading-3",
      "lists: bullet-list, ordered-list, task-list",
      "quote",
      "callout",
      "toggle",
      "code",
      "layout: table, columns-2, columns-3",
      "media: image, file",
      "project: mention, card-list, decision",
      "divider",
    ])
  })

  it("keep in a group only the blocks a menu offers, and show a lone one by itself", () => {
    expect(labels(menuEntries(canTurnInto))).toContain(
      "layout: columns-2, columns-3"
    )
    expect(labels(menuEntries(canTurnInto))).not.toContain("divider")

    const tableAlone = menuEntries((block) => !block.id.startsWith("columns"))
    expect(labels(tableAlone)).toContain("table")
  })
})
