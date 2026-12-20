import { type CardSize, focusSlotLabel } from "@/features/board/model/card-size"
import type { PlanningPreferences } from "@/features/board/model/planning-preferences"
import type { BoardGraphPlanItem } from "@/types/task"

export type PlanTone = "amber" | "rose" | "sky" | "teal" | "zinc"

export function getPlanExplanation(item: BoardGraphPlanItem) {
  const unlockReason = getUnlockReason(item)
  const dueReason = getDueReason(item)
  const isCritical = isCriticalPlanItem(item)

  if (dueReason?.startsWith("Overdue")) {
    return "Do this first: it is overdue and ready to move without waiting on another card."
  }

  if (isCritical && unlockReason) {
    return `Do this first: it keeps the critical path moving and ${formatUnlockReason(
      unlockReason
    )}.`
  }

  if (unlockReason) {
    return `Do this first: it is ready and ${formatUnlockReason(unlockReason)}.`
  }

  if (isCritical) {
    return "Do this first: it is the cleanest ready card on the critical path."
  }

  if (dueReason) {
    return `Do this first: it is ready and ${dueReason.toLowerCase()}.`
  }

  return "Do this first: it is ready and has the strongest impact right now."
}

export type PlanFocus = {
  primary: BoardGraphPlanItem | null
  queued: BoardGraphPlanItem[]
  isNoFitAlternative: boolean
}

export function pickPlanFocus(
  items: BoardGraphPlanItem[],
  maxSize: CardSize | null
): PlanFocus {
  const actionable = items.filter((item) => item.isActionable)
  const candidates = maxSize
    ? actionable.filter((item) => item.fitsMaxSize)
    : actionable

  if (candidates.length > 0) {
    return {
      primary: candidates[0],
      queued: candidates.slice(1, 3),
      isNoFitAlternative: false,
    }
  }

  const alternative =
    actionable.find((item) => item.isShortestAlternative) ?? null

  return {
    primary: alternative,
    queued: [],
    isNoFitAlternative: alternative !== null,
  }
}

export function getNoFitExplanation(
  item: BoardGraphPlanItem,
  maxSize: CardSize | null
) {
  const size = item.size === null ? "" : ` (${item.size})`

  return `Nothing ready fits ${focusSlotLabel(maxSize).toLowerCase()}. This is the smallest ready card${size}.`
}

export function getPlanTags(
  item: BoardGraphPlanItem,
  preferences: PlanningPreferences
) {
  const tags: Array<{ label: string; tone: PlanTone }> = [
    item.isInProgress
      ? { label: "In progress", tone: "amber" }
      : { label: "Ready to start", tone: "teal" },
  ]
  const dueReason = getDueReason(item)
  const unlockReason = getUnlockReason(item)

  if (preferences.maxSize) {
    if (item.size === null) {
      tags.push({ label: "Size unknown", tone: "zinc" })
    } else if (item.fitsMaxSize) {
      tags.push({ label: "Fits your focus slot", tone: "teal" })
    }
  }

  if (item.isAssignedToMe) {
    tags.push({ label: "Assigned to you", tone: "sky" })
  }

  if (item.isContextMatch && preferences.context) {
    tags.push({ label: `#${preferences.context}`, tone: "sky" })
  }

  if (dueReason) {
    tags.push({
      label: dueReason,
      tone: dueReason.startsWith("Overdue") ? "rose" : "amber",
    })
  }

  if (isCriticalPlanItem(item)) {
    tags.push({ label: "Critical path", tone: "teal" })
  }

  if (unlockReason) {
    tags.push({ label: toUnlockTag(unlockReason), tone: "teal" })
  }

  if (item.reasons.includes("High priority")) {
    tags.push({ label: "High priority", tone: "rose" })
  }

  return tags.slice(0, 5)
}

export function getShortPlanReason(item: BoardGraphPlanItem) {
  const unlockReason = getUnlockReason(item)
  const dueReason = getDueReason(item)

  if (unlockReason) {
    return toUnlockTag(unlockReason)
  }

  if (isCriticalPlanItem(item)) {
    return "Keeps the critical path moving"
  }

  if (dueReason) {
    return dueReason
  }

  if (item.reasons.includes("High priority")) {
    return "High priority"
  }

  return "Ready to start"
}

function getUnlockReason(item: BoardGraphPlanItem) {
  return item.reasons.find((reason) => reason.startsWith("Unlocks"))
}

function getDueReason(item: BoardGraphPlanItem) {
  return item.reasons.find(
    (reason) => reason.startsWith("Due") || reason.startsWith("Overdue")
  )
}

function isCriticalPlanItem(item: BoardGraphPlanItem) {
  return item.card.isCriticalPath || item.reasons.includes("Critical path")
}

function toUnlockTag(reason: string) {
  const match = /^Unlocks (\d+)/.exec(reason)

  if (!match) {
    return reason
  }

  const count = Number(match[1])

  return `Unblocks ${count} card${count === 1 ? "" : "s"}`
}

function formatUnlockReason(reason: string) {
  const tag = toUnlockTag(reason)

  return tag.charAt(0).toLowerCase() + tag.slice(1)
}
