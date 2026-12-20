/**
 * The product film: one launch told in five chapters, from "should be" to a
 * forecast that learned the team's pace. The fourth chapter is the landing's
 * own story; the others lead up to it and follow it.
 */
import { chanceBy } from "@/features/board/model/forecast-dots"
import {
  curves,
  launchStory,
  showDay,
} from "@/features/board/model/launch-story"
import {
  click,
  cursor,
  idleCursor,
  set,
  story,
  typing,
  type StoryCursor,
} from "@/features/board/model/story"

type Knot = { day: number; share: number }

/** A plausible curve around a likely day: wider spreads mean less certainty. */
export function curveAround(likelyDay: number, spread: number): Knot[] {
  return [
    { day: Math.max(0, likelyDay - 2.4 * spread), share: 0 },
    { day: Math.max(0, likelyDay - 1.3 * spread), share: 0.1 },
    { day: likelyDay, share: 0.5 },
    { day: likelyDay + 1.05 * spread, share: 0.85 },
    { day: likelyDay + 1.65 * spread, share: 0.95 },
    { day: likelyDay + 2.3 * spread, share: 1 },
  ]
}

/** The curve that gives `share` by `target`, found by moving its likely day. */
export function curveFor(share: number, spread: number, target = showDay) {
  let [early, late] = [-20, 120]
  for (let step = 0; step < 40; step++) {
    const middle = (early + late) / 2
    if (chanceBy(curveAround(middle, spread), target) > share) early = middle
    else late = middle
  }
  return curveAround((early + late) / 2, spread)
}

/* 01 · Doubt: the question every launch gets, and the answer nobody gives. */

export type DoubtFrame = {
  said: number
  isAnswered: boolean
  isSpread: boolean
  isVerdict: boolean
  caption: number
}

export const doubtLines = [
  { who: "nadia", text: "Are we ready for March 15?" },
  { who: "sam", text: "Should be." },
  { who: "jun", text: "Should be." },
] as const

export const doubtCaptions = [
  "Three weeks before the trade show.",
  "Coordina plays the plan out a few thousand times.",
  "Every dot is one way the work can go.",
] as const

export const doubtStory = story<DoubtFrame>(
  { said: 0, isAnswered: false, isSpread: false, isVerdict: false, caption: 0 },
  8000,
  [
    set(500, { said: 1 }),
    set(1500, { said: 2 }),
    set(2200, { said: 3 }),
    set(3400, { isAnswered: true, caption: 1 }),
    set(3900, { isSpread: true }),
    set(5600, { isVerdict: true, caption: 2 }),
  ]
)

/* 02 · Write the work: cards, sizes, and what waits on what. */

export type WriteFrame = {
  cards: number
  draft: string
  links: number
  caption: number
  cursors: Record<"sam", StoryCursor>
}

export const writtenCards = [
  { title: "Pricing page", size: "S", owner: "sam" },
  { title: "Checkout flow", size: "L", owner: "sam" },
  { title: "Push notifications", size: "M", owner: "jun" },
  { title: "Offline mode", size: "L", owner: "jun" },
  { title: "Sync conflicts", size: "M", owner: null },
] as const

/** Which card waits on which, by their place in `writtenCards`, in the order Sam links them. */
export const writtenLinks = [
  { card: 1, waitsOn: 0 },
  { card: 4, waitsOn: 3 },
] as const

export const writeCaptions = [
  "Sam writes the work: a title and a rough size.",
  "Then what waits on what. Every card moves the odds.",
] as const

const writeShares = [1, 0.98, 0.9, 0.77, 0.6, 0.5]
const writeSpreads = [1, 2.5, 3.5, 4.5, 5.5, 6.2]

/** The forecast as Sam writes: more work pushes it out, links push it further. */
export function writeCurve(frame: Pick<WriteFrame, "cards" | "links">) {
  if (frame.links >= writtenLinks.length) return curves.before
  if (frame.links === 1) return curveFor(0.46, 6.5)
  return curveFor(writeShares[frame.cards], writeSpreads[frame.cards])
}

function writeBeats() {
  const beats = [cursor<"sam", WriteFrame>(300, "sam", { at: "composer" })]

  writtenCards.forEach((card, index) => {
    const start = 700 + index * 1650
    beats.push(
      ...typing<WriteFrame>(start, card.title, (frame, draft) => ({
        ...frame,
        draft,
      })),
      set(start + card.title.length * 45 + 250, {
        cards: index + 1,
        draft: "",
      })
    )
  })

  writtenLinks.forEach(({ card }, index) => {
    beats.push(
      ...click<"sam", WriteFrame>(
        9000 + index * 1700,
        "sam",
        `card-${card}`,
        (frame) => ({
          ...frame,
          links: index + 1,
        })
      )
    )
  })

  return [
    ...beats,
    set<WriteFrame>(9000, { caption: 1 }),
    cursor<"sam", WriteFrame>(12_200, "sam", idleCursor),
  ]
}

export const writeStory = story<WriteFrame>(
  { cards: 0, draft: "", links: 0, caption: 0, cursors: { sam: idleCursor } },
  13_400,
  writeBeats()
)

/* 03 · Work moves: done cards pull the date in, new work pushes it out. */

export const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const

export type MovesFrame = {
  day: number
  done: number
  hasNewWork: boolean
  caption: number
  cursors: Record<"jun" | "sam", StoryCursor>
}

/** The cards that land this week, in order. */
export const landing = [
  "Pricing page",
  "Push notifications",
  "Checkout flow",
] as const

export const movesCaptions = [
  "Jun opens My work: what's now, what's next, what's blocked.",
  "Done cards pull the date in.",
  "When a card lands, the work waiting on it is ready.",
  "New work pushes it out. The forecast keeps up with both.",
] as const

const movesShares = [0.41, 0.46, 0.51, 0.56]
const movesSpreads = [6.7, 6.4, 6.1, 5.8]

export function movesCurve(frame: Pick<MovesFrame, "done" | "hasNewWork">) {
  if (frame.hasNewWork || frame.done === 0) return curves.before
  return curveFor(movesShares[frame.done], movesSpreads[frame.done])
}

type MovesHand = "jun" | "sam"

export const movesStory = story<MovesFrame>(
  {
    day: 0,
    done: 0,
    hasNewWork: false,
    caption: 0,
    cursors: { jun: idleCursor, sam: idleCursor },
  },
  11_800,
  [
    cursor<MovesHand, MovesFrame>(500, "jun", { at: "work-now" }),
    set(1500, { day: 1, done: 1, caption: 1 }),
    ...click<MovesHand, MovesFrame>(2300, "jun", "work-check", (frame) => ({
      ...frame,
      day: 2,
      done: 2,
    })),
    set(5000, { day: 3, done: 3, caption: 2 }),
    cursor<MovesHand, MovesFrame>(5300, "jun", { at: "work-ready" }),
    cursor<MovesHand, MovesFrame>(6900, "jun", idleCursor),
    set(7100, { day: 4, caption: 3 }),
    ...click<MovesHand, MovesFrame>(7100, "sam", "add-card", (frame) => ({
      ...frame,
      hasNewWork: true,
    })),
    cursor<MovesHand, MovesFrame>(10_000, "sam", idleCursor),
  ]
)

/* 04 · The call: the landing's own story, without its fade. */

export const callStory = {
  ...launchStory,
  length: 14_800,
  beats: launchStory.beats.filter((beat) => beat.at < 14_800),
}

/* 05 · It learns: the launch ships, and the next forecast starts closer to the truth. */

export type LearnsFrame = {
  phase: "shipped" | "learned" | "next" | "end"
  rows: number
  caption: number
  cursors: Record<"nadia", StoryCursor>
}

export const learnedSizes = [
  { size: "S", ratio: 1.0 },
  { size: "M", ratio: 1.2 },
  { size: "L", ratio: 1.4 },
] as const

export const learnedFrom = 23
export const nextToday = "2027-03-15"
export const nextTargetDay = 46
export const nextCurve = curveFor(0.88, 4.5, nextTargetDay)

export const learnsCaptions = [
  "Shipped on March 14. A day early.",
  "Every finished card teaches Coordina the team's real pace.",
  "So the next forecast starts closer to the truth.",
  "",
] as const

export const learnsStory = story<LearnsFrame>(
  { phase: "shipped", rows: 0, caption: 0, cursors: { nadia: idleCursor } },
  13_000,
  [
    set(3000, { phase: "learned", caption: 1 }),
    set(3500, { rows: 1 }),
    set(3850, { rows: 2 }),
    set(4200, { rows: 3 }),
    set(6600, { phase: "next", caption: 2 }),
    cursor<"nadia", LearnsFrame>(7400, "nadia", {
      at: "beta-status",
      note: "Public beta already looks good.",
    }),
    cursor<"nadia", LearnsFrame>(9700, "nadia", idleCursor),
    set(9800, { phase: "end", caption: 3 }),
  ]
)

export const chapters = [
  {
    id: "doubt",
    title: "Doubt",
    line: "Everyone says it should be fine.",
  },
  {
    id: "write",
    title: "Write the work",
    line: "A title, a rough size, what waits on what.",
  },
  {
    id: "moves",
    title: "Work moves",
    line: "The forecast keeps up on its own.",
  },
  {
    id: "call",
    title: "The call",
    line: "The date can't move. Something else has to.",
  },
  {
    id: "learns",
    title: "It learns",
    line: "Every card teaches it your real pace.",
  },
] as const

export type ChapterId = (typeof chapters)[number]["id"]

/** How long the dots take to cover the stage, hold the title, and clear. */
export const titleCard = { cover: 650, hold: 1500, clear: 2150 }
