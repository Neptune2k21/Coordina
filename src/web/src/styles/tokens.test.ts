import { describe, expect, it } from "vitest"

import tokensCss from "./tokens.css?raw"

type Rgba = [number, number, number, number]

function readBlock(opening: string) {
  const start = tokensCss.indexOf(opening)
  const body = tokensCss.slice(start, tokensCss.indexOf("}", start))
  const values = new Map<string, string>()

  for (const match of body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6,8});/gi)) {
    values.set(match[1], match[2])
  }

  return values
}

const light = readBlock(":root {")
const themes = {
  light,
  dark: new Map([
    ...light,
    ...readBlock("@media (prefers-color-scheme: dark)"),
  ]),
}

function rgba(hex: string): Rgba {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255

  return [channel(1), channel(3), channel(5), hex.length === 9 ? channel(7) : 1]
}

function over([r, g, b, a]: Rgba, [R, G, B]: Rgba): Rgba {
  return [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1]
}

function luminance([r, g, b]: Rgba) {
  const linear = (v: number) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4

  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

function contrast(theme: Map<string, string>, fg: string, ground: string) {
  const bg = rgba(theme.get("bg")!)
  const solid = (name: string) => {
    const color = rgba(theme.get(name)!)

    return color[3] < 1 ? over(color, bg) : color
  }
  const [high, low] = [luminance(solid(fg)), luminance(solid(ground))].sort(
    (a, b) => b - a
  )

  return (high + 0.05) / (low + 0.05)
}

const projectHues = [
  "slate",
  "teal",
  "sky",
  "indigo",
  "rose",
  "amber",
  "emerald",
  "violet",
]

const textPairs: Array<[string, string[]]> = [
  ["ink", ["bg", "surface", "surface-2", "glass"]],
  ["ink-2", ["bg", "surface", "surface-2", "glass"]],
  ["muted", ["bg", "surface", "surface-2", "glass"]],
  ["moss", ["bg", "surface", "moss-soft"]],
  ["prob", ["bg", "surface", "prob-soft"]],
  ["warn", ["bg", "surface", "warn-soft"]],
  ["danger", ["bg", "surface", "danger-soft"]],
  ["on-moss", ["moss", "moss-hi"]],
  ...projectHues.map((hue): [string, string[]] => [
    `project-${hue}`,
    ["bg", "surface", `project-${hue}-soft`],
  ]),
]

const markPairs: Array<[string, string[]]> = [
  ["line-control", ["bg", "surface"]],
  ["moss", ["bg", "surface", "surface-2"]],
]

describe.each(Object.entries(themes))("%s theme", (_, theme) => {
  it.each(textPairs.flatMap(([fg, grounds]) => grounds.map((g) => [fg, g])))(
    "%s text reads on %s at 4.5:1",
    (fg, ground) => {
      expect(contrast(theme, fg, ground)).toBeGreaterThanOrEqual(4.5)
    }
  )

  it.each(markPairs.flatMap(([fg, grounds]) => grounds.map((g) => [fg, g])))(
    "%s marks stand out on %s at 3:1",
    (fg, ground) => {
      expect(contrast(theme, fg, ground)).toBeGreaterThanOrEqual(3)
    }
  )
})
