import { cardSizes } from "@/features/board/model/card-size"
import type { BoardDurationRatio, BoardLearning } from "@/types/task"

export type CalibrationRow = {
  kind: "size" | "label"
  ratio: BoardDurationRatio
}

/** 1.6 reads "1.6×": cards take 60% longer than their size says. */
export function formatRatio(ratio: number) {
  return `${ratio.toFixed(1)}×`
}

export function describeCardCount(count: number) {
  return count === 1 ? "1 card" : `${count} cards`
}

export function describeCalibration(learning: BoardLearning) {
  const { cardCount, median } = learning.team

  if (cardCount === 0) {
    return "Forecasts use the default size ranges: no card to learn from yet."
  }

  return `Learned from ${describeCardCount(cardCount)}: cards take ${formatRatio(median)} their size.`
}

/** Low and high leave one chance in ten out on each side. */
export function describeRange(ratio: BoardDurationRatio) {
  return `8 cards in 10 take ${formatRatio(ratio.low)} to ${formatRatio(ratio.high)} their size`
}

/**
 * The sizes in size order, then the labels with the most cards first, leaving
 * out those no card taught anything.
 */
export function calibrationRows(learning: BoardLearning): CalibrationRow[] {
  const sizes = learning.sizes
    .filter((ratio) => ratio.cardCount > 0)
    .sort((a, b) => sizeRank(a.name) - sizeRank(b.name))
    .map((ratio) => ({ kind: "size" as const, ratio }))
  const labels = learning.labels
    .filter((ratio) => ratio.cardCount > 0)
    .sort((a, b) => b.cardCount - a.cardCount)
    .map((ratio) => ({ kind: "label" as const, ratio }))

  return [...sizes, ...labels]
}

function sizeRank(name: string | null) {
  const rank = cardSizes.indexOf(name as (typeof cardSizes)[number])

  return rank === -1 ? cardSizes.length : rank
}
