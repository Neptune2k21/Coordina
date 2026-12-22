import { describe, expect, it } from "vitest"

import {
  ancestorsOf,
  buildDocTree,
  placementFor,
  titleOf,
} from "@/features/docs/model/doc-tree"
import type { DocPageSummary } from "@/types/doc"

function page(
  id: string,
  parentId: string | null,
  position: number
): DocPageSummary {
  return {
    id,
    parentId,
    position,
    kind: "PAGE",
    title: id,
    icon: null,
    cover: null,
    width: "READABLE",
    access: "PROJECT_EDIT",
    permission: "MANAGE",
    createdById: "u",
    createdAt: "2027-02-19T09:00:00Z",
    updatedById: "u",
    updatedAt: "2027-02-19T09:00:00Z",
    trashedAt: null,
  }
}

// specs ─ billing, search ; notes
const pages = [
  page("specs", null, 0),
  page("billing", "specs", 0),
  page("search", "specs", 1),
  page("notes", null, 1),
]

describe("the documents tree", () => {
  it("nests pages under their parents in order", () => {
    const tree = buildDocTree([pages[3], pages[2], pages[1], pages[0]])

    expect(tree.map((node) => node.page.id)).toEqual(["specs", "notes"])
    expect(tree[0].children.map((node) => node.page.id)).toEqual([
      "billing",
      "search",
    ])
  })

  it("lists the pages above a page, the top one first", () => {
    const deep = [...pages, page("pricing", "billing", 0)]

    expect(ancestorsOf(deep, "pricing").map((entry) => entry.id)).toEqual([
      "specs",
      "billing",
    ])
    expect(ancestorsOf(deep, "notes")).toEqual([])
  })

  it("places a dropped page before, after or inside its target", () => {
    expect(placementFor(pages, "notes", "billing", "before")).toEqual({
      parentId: "specs",
      position: 0,
    })
    expect(placementFor(pages, "billing", "search", "after")).toEqual({
      parentId: "specs",
      position: 1,
    })
    expect(placementFor(pages, "notes", "specs", "inside")).toEqual({
      parentId: "specs",
      position: 2,
    })
  })

  it("refuses to drop a page on itself or inside its subpages", () => {
    expect(placementFor(pages, "specs", "specs", "after")).toBeNull()
    expect(placementFor(pages, "specs", "billing", "inside")).toBeNull()
  })

  it("names untitled pages and folders", () => {
    expect(titleOf({ title: "  ", kind: "PAGE" })).toBe("Untitled")
    expect(titleOf({ title: "", kind: "FOLDER" })).toBe("New folder")
  })
})
