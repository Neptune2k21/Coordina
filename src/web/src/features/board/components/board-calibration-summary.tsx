import { ChartLine } from "@phosphor-icons/react"
import { useState } from "react"

import { Tag } from "@/components/ui/badge"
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
    <div className="grid gap-1.5 px-1 text-caption text-muted max-sm:hidden">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <ChartLine className="size-3.5 shrink-0" />
        <span>{describeCalibration(learning)}</span>
        {rows.length > 0 ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-expanded={isOpen}
            className="h-auto px-0 text-caption"
            onClick={() => setIsOpen((current) => !current)}
          >
            {isOpen ? "Hide by size and label" : "By size and label"}
          </Button>
        ) : null}
      </div>
      {isOpen ? (
        <ul
          aria-label="Calibration by size and label"
          className="flex flex-wrap gap-1.5"
        >
          {rows.map(({ kind, ratio }) => (
            <li key={`${kind}-${ratio.name}`} title={describeRange(ratio)}>
              <Tag tone="neutral">
                {kind === "size" ? `Size ${ratio.name}` : ratio.name}{" "}
                <span className="font-mono text-ink">
                  {formatRatio(ratio.median)}
                </span>{" "}
                <span className="text-muted">
                  ({describeCardCount(ratio.cardCount)})
                </span>
              </Tag>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
