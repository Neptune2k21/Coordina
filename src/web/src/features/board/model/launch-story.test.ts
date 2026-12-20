import { describe, expect, it } from "vitest"

import { chanceBy, forecastDots } from "@/features/board/model/forecast-dots"
import {
  curves,
  firstFrame,
  lastStoryDay,
  launchStory,
  restingFrame,
  showDay,
  storyLength,
  triedDay,
} from "@/features/board/model/launch-story"
import { isOnTrack, percent } from "@/features/board/model/milestones"
import { frameAt } from "@/features/board/model/story"

const chanceOn = (plan: keyof typeof curves) =>
  percent(chanceBy(curves[plan], showDay))

describe("the launch story", () => {
  it("starts at risk, stays at risk after the cut, and ends on track", () => {
    expect(chanceOn("before")).toBe(41)
    expect(chanceOn("cut")).toBe(82)
    expect(chanceOn("staffed")).toBe(91)
    expect(isOnTrack(chanceBy(curves.cut, showDay))).toBe(false)
    expect(isOnTrack(chanceBy(curves.staffed, showDay))).toBe(true)
  })

  it("shows what a later date would buy before coming back to the show", () => {
    const days = Array.from(
      { length: storyLength / 50 },
      (_, step) => frameAt(launchStory, step * 50).targetDay
    )

    expect(Math.max(...days)).toBe(triedDay)
    expect(percent(chanceBy(curves.before, triedDay))).toBe(85)
    expect(frameAt(launchStory, storyLength).targetDay).toBe(showDay)
  })

  it("keeps every dot on the axis it draws", () => {
    for (const curve of Object.values(curves)) {
      expect(Math.max(...forecastDots(curve))).toBeLessThanOrEqual(lastStoryDay)
    }
  })

  it("plays every beat within one loop and ends with the plan applied", () => {
    for (const beat of launchStory.beats) {
      expect(beat.at).toBeGreaterThan(0)
      expect(beat.at).toBeLessThan(storyLength)
    }

    expect(frameAt(launchStory, 0)).toEqual(firstFrame)
    expect(frameAt(launchStory, storyLength)).toMatchObject({
      plan: "staffed",
      panel: null,
      isFading: true,
    })
  })

  it("rests on the applied plan, fully shown", () => {
    expect(restingFrame).toMatchObject({
      plan: "staffed",
      panel: null,
      caption: 5,
      isFading: false,
    })
  })
})
