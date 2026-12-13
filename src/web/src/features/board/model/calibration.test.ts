import { describe, expect, it } from "vitest"

import {
  calibrationRows,
  describeCalibration,
  describeRange,
  formatRatio,
} from "@/features/board/model/calibration"
import type { BoardDurationRatio, BoardLearning } from "@/types/task"

function ratio(
  name: string | null,
  median: number,
  cardCount: number
): BoardDurationRatio {
  return { name, low: median * 0.6, median, high: median * 1.8, cardCount }
}

function learning(overrides: Partial<BoardLearning> = {}): BoardLearning {
  return {
    team: ratio(null, 1.3, 48),
    sizes: [],
    labels: [],
    newCardsPerCompletedCard: 0,
    cards: null,
    milestones: null,
    ...overrides,
  }
}

describe("calibration", () => {
  it("says how many cards the forecasts learned from, and the team's ratio", () => {
    expect(describeCalibration(learning())).toBe(
      "Learned from 48 cards: cards take 1.3× their size."
    )
    expect(describeCalibration(learning({ team: ratio(null, 1.04, 1) }))).toBe(
      "Learned from 1 card: cards take 1.0× their size."
    )
  })

  it("says the default ranges are used before any card is learned from", () => {
    expect(describeCalibration(learning({ team: ratio(null, 1, 0) }))).toBe(
      "Forecasts use the default size ranges: no card to learn from yet."
    )
  })

  it("lists sizes in size order, then labels with the most cards first", () => {
    const rows = calibrationRows(
      learning({
        sizes: [ratio("L", 1.2, 3), ratio("XS", 1, 12), ratio("M", 1.6, 20)],
        labels: [ratio("design", 0.9, 4), ratio("backend", 1.6, 32)],
      })
    )

    expect(rows.map((row) => `${row.kind} ${row.ratio.name}`)).toEqual([
      "size XS",
      "size M",
      "size L",
      "label backend",
      "label design",
    ])
  })

  it("leaves out sizes and labels no card taught anything", () => {
    const rows = calibrationRows(
      learning({
        sizes: [ratio("S", 1, 0)],
        labels: [ratio("ops", 1, 0)],
      })
    )

    expect(rows).toEqual([])
  })

  it("describes the range eight cards in ten fall in", () => {
    expect(formatRatio(1.55)).toBe("1.6×")
    expect(
      describeRange({
        name: "M",
        low: 0.9,
        median: 1.6,
        high: 2.4,
        cardCount: 20,
      })
    ).toBe("8 cards in 10 take 0.9× to 2.4× their size")
  })
})
