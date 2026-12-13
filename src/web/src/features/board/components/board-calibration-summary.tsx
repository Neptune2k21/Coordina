import { ChartLine } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  calibrationRows,
  describeCalibration,
  describeCardCount,
  describeRange,
  formatRatio,
} from "@/features/board/model/calibration"
import type { BoardLearning } from "@/types/task"

/** What the milestones' forecasts learned from the team's past cards. */
export function BoardCalibrationSummary({
  learning,
}: {
  learning: BoardLearning
}) {
  const [isOpen, setIsOpen] = useState(false)
  const rows = calibrationRows(learning)

  return (
    <div className="grid gap-1 rounded-md border border-dashed border-zinc-950/10 px-2 py-1.5 text-xs dark:border-white/10">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <ChartLine className="size-3.5 shrink-0 text-muted-foreground" />
        <span>{describeCalibration(learning)}</span>
        {rows.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={isOpen}
            className="ml-auto h-6 rounded-md px-2 text-[11px]"
            onClick={() => setIsOpen((current) => !current)}
          >
            {isOpen ? "Hide by size and label" : "By size and label"}
          </Button>
        ) : null}
      </div>
      {isOpen ? (
        <ul
          aria-label="Calibration by size and label"
          className="flex flex-wrap gap-1"
        >
          {rows.map(({ kind, ratio }) => (
            <li
              key={`${kind}-${ratio.name}`}
              title={describeRange(ratio)}
              className="rounded-sm bg-zinc-950/5 px-1.5 py-0.5 dark:bg-white/10"
            >
              <span className="font-medium">
                {kind === "size" ? `Size ${ratio.name}` : ratio.name}
              </span>{" "}
              <span className="font-semibold">{formatRatio(ratio.median)}</span>{" "}
              <span className="text-muted-foreground">
                ({describeCardCount(ratio.cardCount)})
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
