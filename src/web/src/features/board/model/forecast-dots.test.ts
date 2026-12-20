import { describe, expect, it } from "vitest"

import {
  addDays,
  chanceBy,
  daysBetween,
  forecastCurve,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import type { BoardMilestone } from "@/types/task"

const today = "2027-01-04"
const milestone = {
  bestCaseDate: "2027-01-10",
  forecastDate: "2027-01-15",
  commitDate: "2027-01-19",
  worstCaseDate: "2027-01-22",
} as BoardMilestone

describe("forecast dots", () => {
  it("counts days between dates", () => {
    expect(daysBetween(today, "2027-01-15")).toBe(11)
    expect(addDays(today, 11)).toBe("2027-01-15")
  })

  it("has no curve until the engine gives every percentile", () => {
    expect(
      forecastCurve({ ...milestone, worstCaseDate: null }, today)
    ).toBeNull()
  })

  it("reads the engine's percentiles back off the curve", () => {
    const curve = forecastCurve(milestone, today)!

    expect(chanceBy(curve, 11)).toBeCloseTo(0.5)
    expect(chanceBy(curve, 15)).toBeCloseTo(0.85)
    expect(chanceBy(curve, -1)).toBe(0)
    expect(chanceBy(curve, 100)).toBe(1)
  })

  it("spreads the dots like the futures: half land by the likely day", () => {
    const curve = forecastCurve(milestone, today)!
    const dots = forecastDots(curve, 80)

    expect(dots).toHaveLength(80)
    expect(dots.filter((day) => day <= 11).length).toBeGreaterThanOrEqual(38)
    expect(dots.filter((day) => day <= 11).length).toBeLessThanOrEqual(44)
    expect(Math.max(...dots)).toBeLessThanOrEqual(21)
  })
})
