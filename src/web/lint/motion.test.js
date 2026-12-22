// @vitest-environment node
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

import { easeOut, springSoft } from "../src/lib/motion.ts"

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8")

describe("motion", () => {
  it("moves from code exactly as from CSS", () => {
    expect(css).toContain(`--ease-out: ${easeOut};`)
    expect(css).toContain(`--ease-spring-soft: ${springSoft};`)
  })
})
