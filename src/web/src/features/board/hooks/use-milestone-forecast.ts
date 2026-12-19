import { useMemo } from "react"

import { todayDateKey } from "@/features/board/model/dates"
import {
  daysBetween,
  forecastCurve,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import type { BoardMilestone } from "@/types/task"

/** The milestone's forecast as dots, in days from today, and where its target falls. */
export function useMilestoneForecast(milestone: BoardMilestone) {
  return useMemo(() => {
    const today = todayDateKey()
    const curve = forecastCurve(milestone, today)
    return {
      today,
      curve,
      dots: curve ? forecastDots(curve) : [],
      targetDay: daysBetween(today, milestone.targetDate),
    }
  }, [milestone])
}
