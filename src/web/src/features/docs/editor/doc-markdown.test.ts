import { describe, expect, it } from "vitest"

import { looksLikeMarkdown } from "@/features/docs/editor/doc-markdown"
import { docMarkdown } from "@/features/docs/editor/doc-schema"
import type { DocContent } from "@/types/doc"

const blocks = (markdown: string) =>
  (docMarkdown.parse(markdown).toJSON() as DocContent).content ?? []

describe("Markdown", () => {
  it("reads every block the editor has", () => {
    const parsed = blocks(
      [
        "# Launch",
        "Ship **before** the *fair*, see [spec](https://coordina.app/spec) and `npm run`.",
        "- one\n- two",
        "1. first\n2. second",
        "- [ ] book the booth\n- [x] print flyers",
        "> quoted",
        "> [!WARNING]\n> Payments are not live yet.",
        "```ts\nconst a = 1\n```",
        "---",
      ].join("\n\n")
    )

    expect(parsed.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "bulletList",
      "orderedList",
      "taskList",
      "blockquote",
      "callout",
      "codeBlock",
      "horizontalRule",
    ])
    expect(parsed[4].content?.map((item) => item.attrs?.checked)).toEqual([
      false,
      true,
    ])
    expect(parsed[6].attrs?.tone).toBe("warning")
    expect(parsed[7].attrs?.language).toBe("typescript")
  })

  it("writes back what it reads", () => {
    const markdown = [
      "## Goals",
      "Ship **before** the *fair* with ~~offline~~ `push`.",
      "- one\n- two",
      "1. first\n2. second",
      "- [ ] book the booth\n- [x] print flyers",
      "> quoted",
      "> [!TIP]\n> Use the staging card.",
      "```typescript\nconst a = 1\n```",
      "---",
    ].join("\n\n")

    expect(docMarkdown.serialize(docMarkdown.parse(markdown))).toBe(markdown)
  })

  it("keeps scripts out of links", () => {
    const [paragraph] = blocks(
      "[click](javascript:alert(1)) and [ok](https://coordina.app)"
    )
    const links = (paragraph.content ?? []).flatMap((node) =>
      (node.marks ?? [])
        .filter((mark) => mark.type === "link")
        .map((mark) => mark.attrs?.href)
    )

    expect(links).toEqual(["https://coordina.app"])
  })

  it.each([
    ["# Title", true],
    ["- item", true],
    ["Some **bold** text", true],
    ["[a link](https://x.y)", true],
    ["| Step | Date |\n| --- | --- |\n| Beta | Mar 1 |", true],
    ["Just a sentence.", false],
    ["Price: 3 * 4 = 12", false],
  ])("tells Markdown in %j: %s", (text, expected) => {
    expect(looksLikeMarkdown(text)).toBe(expected)
  })
})
