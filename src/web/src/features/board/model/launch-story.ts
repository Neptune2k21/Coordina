/**
 * The landing page's story: a booth is booked for March 15, the plan is at
 * 41%, and two proposals from Coordina put it on track without moving the date.
 * Each beat changes the scene at a point in time; the scene replays in a loop.
 */

import {
  click,
  cursor,
  frameAt,
  idleCursor,
  set,
  story,
  type StoryCursor,
} from "@/features/board/model/story"

export const storyToday = "2027-02-19"
export const showDay = 24
export const storyLength = 16_000
const fadeAt = 15_200

export const cast = {
  nadia: { name: "Nadia Okafor", tone: "prob" },
  sam: { name: "Sam Rivera", tone: "moss" },
  jun: { name: "Jun Park", tone: "warn" },
} as const

export type Plan = "before" | "cut" | "staffed"

/** The engine's curve of finish days for each step of the story, in days from `storyToday`. */
export const curves = {
  before: [
    { day: 13, share: 0 },
    { day: 17, share: 0.1 },
    { day: 26, share: 0.5 },
    { day: 33, share: 0.85 },
    { day: 38, share: 0.95 },
    { day: 42, share: 1 },
  ],
  cut: [
    { day: 9, share: 0 },
    { day: 13, share: 0.1 },
    { day: 18, share: 0.5 },
    { day: 24.5, share: 0.85 },
    { day: 29, share: 0.95 },
    { day: 33, share: 1 },
  ],
  staffed: [
    { day: 7, share: 0 },
    { day: 11, share: 0.1 },
    { day: 16, share: 0.5 },
    { day: 21.5, share: 0.85 },
    { day: 26, share: 0.95 },
    { day: 29, share: 1 },
  ],
} satisfies Record<Plan, Array<{ day: number; share: number }>>

/** The furthest day any curve reaches, so the axis stays still while the dots move. */
export const lastStoryDay = 42

export const captions = [
  "The trade show is on March 15. The booth is booked.",
  "Nadia checks what a later date would buy.",
  "The date can't move. So what can?",
  "Sam asks Coordina what to take out.",
  "Then who should take what.",
  "Two decisions. On track for March 15.",
] as const

export type CursorId = "nadia" | "sam"

export type StoryFrame = {
  plan: Plan
  targetDay: number
  panel: "scope" | "staffing" | null
  isPanelReady: boolean
  caption: number
  isFading: boolean
  cursors: Record<CursorId, StoryCursor>
}

export const firstFrame: StoryFrame = {
  plan: "before",
  targetDay: showDay,
  panel: null,
  isPanelReady: false,
  caption: 0,
  isFading: false,
  cursors: { nadia: idleCursor, sam: idleCursor },
}

const at = (time: number, patch: Partial<StoryFrame>) =>
  set<StoryFrame>(time, patch)
const hand = (time: number, id: CursorId, patch: Partial<StoryCursor>) =>
  cursor<CursorId, StoryFrame>(time, id, patch)
const press = (time: number, anchor: string, patch: Partial<StoryFrame>) =>
  click<CursorId, StoryFrame>(time, "sam", anchor, (frame) => ({
    ...frame,
    ...patch,
  }))

/** Moves the target one day at a time, as a hand dragging it would. */
function drag(from: number, to: number, time: number, duration: number) {
  const steps = Math.abs(to - from)
  const direction = Math.sign(to - from)

  return Array.from({ length: steps }, (_, step) =>
    at(Math.round(time + ((step + 1) * duration) / steps), {
      targetDay: from + (step + 1) * direction,
    })
  )
}

/** The furthest a later date is tried before the team comes back to the show. */
export const triedDay = 33

export const launchStory = story(firstFrame, storyLength, [
  hand(600, "nadia", { at: "target" }),
  at(1500, { caption: 1 }),
  hand(1500, "nadia", { isPressed: true }),
  ...drag(showDay, triedDay, 1600, 1100),
  at(3100, { caption: 2 }),
  hand(3100, "nadia", { note: "The booth is booked. March 15 stays." }),
  ...drag(triedDay, showDay, 3700, 600),
  hand(4500, "nadia", { isPressed: false }),
  at(5200, { caption: 3 }),
  hand(5200, "nadia", idleCursor),
  ...press(5200, "cut", { panel: "scope", isPanelReady: false }),
  at(6800, { isPanelReady: true }),
  ...press(7400, "take-out", { panel: null, plan: "cut" }),
  at(9400, { caption: 4 }),
  ...press(9400, "share", { panel: "staffing", isPanelReady: false }),
  at(11_000, { isPanelReady: true }),
  ...press(11_600, "apply", { panel: null, plan: "staffed", caption: 5 }),
  hand(13_000, "nadia", { at: "status", note: "March 15 it is." }),
  hand(13_000, "sam", idleCursor),
  at(fadeAt, { isFading: true }),
])

/** The story at rest, for those who prefer no motion: the plan applied, before the loop fades out. */
export const restingFrame = frameAt(launchStory, fadeAt - 1)
