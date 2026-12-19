import type { BoardMilestone } from "@/types/task"

const dayMs = 24 * 60 * 60 * 1000

export const dotsPerForecast = 80

/** Whole days from `from` to `to`, both yyyy-mm-dd. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / dayMs)
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)
}

type Knot = { day: number; share: number }

/**
 * The engine reports when a milestone is done with 10, 50, 85 and 95% chances.
 * Joining those points draws the curve of possible finish days; the ends are
 * stretched by the spread around them so the shape stays plausible.
 */
export function forecastCurve(milestone: BoardMilestone, today: string) {
  const { bestCaseDate, forecastDate, commitDate, worstCaseDate } = milestone

  if (!bestCaseDate || !forecastDate || !commitDate || !worstCaseDate) {
    return null
  }

  const p10 = daysBetween(today, bestCaseDate)
  const p50 = Math.max(p10, daysBetween(today, forecastDate))
  const p85 = Math.max(p50, daysBetween(today, commitDate))
  const p95 = Math.max(p85, daysBetween(today, worstCaseDate))

  return [
    { day: Math.max(0, p10 - (p50 - p10) * 0.6), share: 0 },
    { day: p10, share: 0.1 },
    { day: p50, share: 0.5 },
    { day: p85, share: 0.85 },
    { day: p95, share: 0.95 },
    { day: p95 + Math.max(1, p95 - p85), share: 1 },
  ] satisfies Knot[]
}

/** The share of futures done by `day`, read off the curve. */
export function chanceBy(curve: readonly Knot[], day: number) {
  if (day < curve[0].day) return 0

  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [curve[i - 1], curve[i]]
    if (day <= b.day) {
      return b.day === a.day
        ? b.share
        : a.share + ((day - a.day) / (b.day - a.day)) * (b.share - a.share)
    }
  }

  return 1
}

/** One finish day per dot, evenly spread over the curve's shares. */
export function forecastDots(curve: readonly Knot[], count = dotsPerForecast) {
  return Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count
    const i = curve.findIndex((knot) => knot.share >= share)
    const [a, b] = [curve[i - 1], curve[i]]
    return Math.round(
      a.day + ((share - a.share) / (b.share - a.share)) * (b.day - a.day)
    )
  })
}
