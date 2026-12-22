import { describe, expect, it } from "vitest"

import {
  docFilesSource,
  parseDocFilesSource,
} from "@/features/docs/model/doc-files-source"

const id = (digit: string) => `${digit.repeat(8)}-0000-4000-8000-000000000000`

describe("a page's address on copied files", () => {
  it("reads back what it wrote, without the session", () => {
    const scope = {
      accessToken: "secret",
      workspaceId: id("a"),
      projectId: id("b"),
    }
    const source = docFilesSource(scope, id("c"))

    expect(source).not.toContain("secret")
    expect(parseDocFilesSource(source)).toEqual({
      workspaceId: id("a"),
      projectId: id("b"),
      pageId: id("c"),
    })
  })

  it.each([
    "",
    `${id("a")}/${id("b")}`,
    `${id("a")}/${id("b")}/../../auth`,
    `${id("a")}/${id("b")}/${id("c")}?x=1`,
  ])("refuses %j", (source) => {
    expect(parseDocFilesSource(source)).toBeNull()
  })
})
