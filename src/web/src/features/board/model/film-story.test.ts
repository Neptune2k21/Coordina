import { describe, expect, it } from "vitest"

import {
  callStory,
  curveFor,
  doubtStory,
  learnsStory,
  movesCurve,
  movesStory,
  nextCurve,
  nextTargetDay,
  writeCurve,
  writeStory,
  writtenCards,
} from "@/features/board/model/film-story"
import { chanceBy, forecastDots } from "@/features/board/model/forecast-dots"
import { lastStoryDay, showDay } from "@/features/board/model/launch-story"
import { percent } from "@/features/board/model/milestones"
import { frameAt } from "@/features/board/model/story"

const chance = (curve: Array<{ day: number; share: number }>, day = showDay) =>
  percent(chanceBy(curve, day))

describe("the product film", () => {
  it("finds the curve that gives a chance by a day", () => {
    expect(chance(curveFor(0.63, 5))).toBe(63)
    expect(chance(curveFor(0.2, 3, 40), 40)).toBe(20)
  })

  it("loses odds with every card Sam writes and lands on the launch's 41%", () => {
    const odds = writtenCards.map((_, index) =>
      chance(writeCurve({ cards: index + 1, links: 0 }))
    )

    expect(odds).toEqual([...odds].sort((a, b) => b - a))
    expect(chance(writeCurve({ cards: 5, links: 1 }))).toBeLessThan(odds[4])
    expect(chance(writeCurve(frameAt(writeStory, writeStory.length)))).toBe(41)
  })

  it("gains odds as cards land, then gives them back to new work", () => {
    const odds = [0, 1, 2, 3].map((done) =>
      chance(movesCurve({ done, hasNewWork: false }))
    )

    expect(odds).toEqual([41, 46, 51, 56])
    expect(chance(movesCurve(frameAt(movesStory, movesStory.length)))).toBe(41)
  })

  it("starts the next milestone at a calibrated 88%", () => {
    expect(chance(nextCurve, nextTargetDay)).toBe(88)
  })

  it("keeps the dots of every chapter on the axis the launch draws", () => {
    const frames = [
      ...writtenCards.map((_, index) =>
        writeCurve({ cards: index + 1, links: 0 })
      ),
      ...[1, 2, 3].map((done) => movesCurve({ done, hasNewWork: false })),
    ]

    for (const curve of frames) {
      expect(Math.max(...forecastDots(curve))).toBeLessThanOrEqual(lastStoryDay)
      expect(Math.min(...forecastDots(curve))).toBeGreaterThanOrEqual(0)
    }
  })

  it("plays every beat inside its chapter", () => {
    for (const scene of [
      doubtStory,
      writeStory,
      movesStory,
      callStory,
      learnsStory,
    ]) {
      const last = scene.beats.at(-1)?.at ?? 0
      expect(last).toBeLessThan(scene.length)
    }
    expect(frameAt(callStory, callStory.length).isFading).toBe(false)
  })
})
