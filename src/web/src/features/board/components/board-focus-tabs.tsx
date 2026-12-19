import { Tabs } from "@/components/ui/tabs"
import type {
  BoardFocus,
  BoardMetrics,
} from "@/features/board/model/board-selectors"

type BoardFocusTabsProps = {
  focus: BoardFocus
  metrics: BoardMetrics
  myCardCount: number
  memberCount: number
  onFocusChange: (focus: BoardFocus) => void
}

export function BoardFocusTabs({
  focus,
  metrics,
  myCardCount,
  memberCount,
  onFocusChange,
}: BoardFocusTabsProps) {
  const tabs: Array<{ value: BoardFocus; label: string; count: number }> = [
    { value: "all", label: "All", count: metrics.total },
    { value: "mine", label: "Mine", count: myCardCount },
    { value: "risk", label: "Needs attention", count: metrics.risk },
    {
      value: "due-soon",
      label: "Due soon",
      count: metrics.dueSoon + metrics.overdue,
    },
  ]

  if (memberCount > 1 || focus === "unassigned") {
    tabs.push({
      value: "unassigned",
      label: "Unassigned",
      count: metrics.unassigned,
    })
  }

  return (
    <Tabs
      aria-label="Board focus"
      tabs={tabs}
      value={focus}
      onValueChange={onFocusChange}
    />
  )
}
