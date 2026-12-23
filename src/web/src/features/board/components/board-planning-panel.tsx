import { CaretRight, Target } from "@phosphor-icons/react"

import { CardId } from "@/components/ui/card-id"
import { Tag, type Tone } from "@/components/ui/badge"
import { NativeSelect } from "@/components/ui/native-select"
import { Progress } from "@/components/ui/progress"
import {
  type CardSize,
  focusSlotLabel,
  focusSlotOptions,
} from "@/features/board/model/card-size"
import type {
  BoardMetrics,
  WipAlert,
} from "@/features/board/model/board-selectors"
import {
  type PlanTone,
  getNoFitExplanation,
  getPlanExplanation,
  getPlanTags,
  getShortPlanReason,
  pickPlanFocus,
} from "@/features/board/model/planning-insights"
import { type PlanningPreferences } from "@/features/board/model/planning-preferences"
import type { BoardGraph, BoardGraphPlanItem } from "@/types/task"

const toneOf: Record<PlanTone, Tone> = {
  teal: "moss",
  amber: "warn",
  rose: "danger",
  sky: "neutral",
  zinc: "neutral",
}

type BoardPlanningPanelProps = {
  graph: BoardGraph | null
  labels: string[]
  memberCount: number
  metrics: BoardMetrics
  preferences: PlanningPreferences
  onPreferencesChange: (preferences: PlanningPreferences) => void
  onSelectCard: (cardId: string) => void
  wipAlerts: WipAlert[]
}

/** What to do next, pinned beside the board so it stays in view while the lists scroll. */
export function BoardPlanningPanel({
  graph,
  labels,
  memberCount,
  metrics,
  preferences,
  onPreferencesChange,
  onSelectCard,
  wipAlerts,
}: BoardPlanningPanelProps) {
  const planItems = graph?.planItems ?? []
  const { primary, queued, isNoFitAlternative } = pickPlanFocus(
    planItems,
    preferences.maxSize
  )
  const waitingCount = planItems.filter((item) => !item.isActionable).length
  const criticalPath = graph?.criticalPath ?? []
  const criticalStart = criticalPath[0] ?? null
  const dueCount = metrics.overdue + metrics.dueSoon

  return (
    <aside
      aria-label="Plan"
      className="flex w-[340px] shrink-0 flex-col gap-5 overflow-y-auto overscroll-contain rounded-xl p-4 glass max-lg:order-first max-lg:max-h-[45svh] max-lg:w-full"
    >
      <header className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-title-3">Next step</h2>
          {graph?.isAcyclic === false ? (
            <Tag tone="danger" dot>
              Dependency loop
            </Tag>
          ) : null}
        </div>
        <p className="text-caption text-muted">
          Picked from your dates, blockers, sizes and what each card unblocks.
        </p>
      </header>

      <PlanningControls
        labels={labels}
        preferences={preferences}
        onPreferencesChange={onPreferencesChange}
      />

      {primary ? (
        <button
          type="button"
          onClick={() => onSelectCard(primary.card.id)}
          className="grid gap-2 rounded-md border border-line bg-surface p-3.5 text-left elevation-1 transition-[translate,box-shadow] duration-(--dur-state) ease-spring-soft outline-none hover:-translate-y-0.5 hover:elevation-lift focus-visible:shadow-(--focus-ring)"
        >
          <span className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-linear-to-br from-moss-hi to-moss text-on-moss shadow-(--shadow-moss)">
              <Target className="size-[18px]" weight="bold" />
            </span>
            <span className="grid min-w-0 gap-1">
              <span className="text-body-strong">{primary.card.title}</span>
              <span className="text-caption text-ink-2">
                {isNoFitAlternative
                  ? getNoFitExplanation(primary, preferences.maxSize)
                  : getPlanExplanation(primary)}
              </span>
            </span>
          </span>
          <span className="flex flex-wrap gap-1.5 pl-12">
            {getPlanTags(primary, preferences).map((tag) => (
              <Tag key={tag.label} tone={toneOf[tag.tone]}>
                {tag.label}
              </Tag>
            ))}
          </span>
        </button>
      ) : (
        <p className="rounded-md bg-surface-2 p-3.5 text-body text-ink-2">
          {preferences.maxSize && planItems.some((item) => item.isActionable)
            ? `Nothing ready fits ${focusSlotLabel(
                preferences.maxSize
              ).toLowerCase()}. Size the ready cards or pick a longer focus slot.`
            : "No next step yet. Give cards a size, a date or a dependency so the planner can rank them."}
        </p>
      )}

      {queued.length > 0 ? (
        <section aria-labelledby="plan-then" className="grid gap-1.5">
          <h3 id="plan-then" className="text-label text-ink-2">
            Then
          </h3>
          <ol className="grid gap-1">
            {queued.map((item, index) => (
              <li key={item.card.id}>
                <QueuedItem
                  item={item}
                  rank={index + 2}
                  onSelectCard={onSelectCard}
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="plan-health" className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 id="plan-health" className="text-label text-ink-2">
            Board health
          </h3>
          {wipAlerts.length > 0 ? (
            <Tag tone="warn" dot>
              {wipAlerts.length} list{wipAlerts.length === 1 ? "" : "s"} over
              limit
            </Tag>
          ) : metrics.blocked === 0 && metrics.overdue === 0 ? (
            <Tag tone="moss" dot>
              Flowing
            </Tag>
          ) : null}
        </div>
        <Progress
          value={metrics.completionRate}
          label={`${metrics.completed} done`}
          detail={`${metrics.active} active`}
        />
        <ul className="grid gap-1 text-body text-ink-2">
          <HealthLine count={metrics.blocked} tone="warn">
            blocked
          </HealthLine>
          <HealthLine
            count={dueCount}
            tone={metrics.overdue > 0 ? "danger" : "warn"}
          >
            {metrics.overdue > 0 ? "overdue or due soon" : "due soon"}
          </HealthLine>
          {memberCount > 1 ? (
            <HealthLine count={metrics.unassigned} tone="neutral">
              without an owner
            </HealthLine>
          ) : null}
        </ul>
        {waitingCount > 0 ? (
          <p className="text-caption text-muted">
            {waitingCount} card{waitingCount === 1 ? "" : "s"} waiting on
            another card.
          </p>
        ) : null}
        {criticalStart && criticalPath.length > 1 ? (
          <button
            type="button"
            onClick={() => onSelectCard(criticalStart.id)}
            className="flex items-center gap-2.5 rounded-sm bg-moss-soft px-3 py-2.5 text-left outline-none hover:brightness-[0.98] focus-visible:shadow-(--focus-ring)"
          >
            <svg
              viewBox="0 0 14 6"
              aria-hidden
              className="h-1.5 w-3.5 shrink-0 fill-moss"
            >
              <circle cx="2" cy="3" r="2" />
              <circle cx="7" cy="3" r="2" />
              <circle cx="12" cy="3" r="2" />
            </svg>
            <span className="grid min-w-0 flex-1">
              <span className="text-label text-moss">
                Critical path starts here
              </span>
              <span className="truncate text-caption text-ink-2">
                {criticalStart.title} · {criticalPath.length} cards
              </span>
            </span>
            <CaretRight className="size-4 text-moss" />
          </button>
        ) : null}
      </section>
    </aside>
  )
}

function HealthLine({
  count,
  tone,
  children,
}: {
  count: number
  tone: Tone
  children: React.ReactNode
}) {
  if (count === 0) {
    return null
  }

  return (
    <li className="flex items-center gap-2">
      <Tag tone={tone} className="min-w-8 justify-center font-mono">
        {count}
      </Tag>
      {children}
    </li>
  )
}

function PlanningControls({
  labels,
  preferences,
  onPreferencesChange,
}: {
  labels: string[]
  preferences: PlanningPreferences
  onPreferencesChange: (preferences: PlanningPreferences) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <NativeSelect
        aria-label="Focus slot"
        className="h-9 text-label"
        value={preferences.maxSize ?? ""}
        onChange={(event) =>
          onPreferencesChange({
            ...preferences,
            maxSize: (event.target.value || null) as CardSize | null,
          })
        }
      >
        {focusSlotOptions.map((option) => (
          <option key={option.label} value={option.value ?? ""}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Planning context"
        className="h-9 text-label"
        value={preferences.context ?? ""}
        onChange={(event) =>
          onPreferencesChange({
            ...preferences,
            context: event.target.value || null,
          })
        }
      >
        <option value="">All labels</option>
        {labels.map((label) => (
          <option key={label} value={label}>
            #{label}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}

function QueuedItem({
  item,
  onSelectCard,
  rank,
}: {
  item: BoardGraphPlanItem
  onSelectCard: (cardId: string) => void
  rank: number
}) {
  return (
    <button
      type="button"
      onClick={() => onSelectCard(item.card.id)}
      className="flex w-full min-w-0 items-center gap-2.5 rounded-sm bg-surface-2 px-2.5 py-2 text-left outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-tray font-mono text-data-sm text-muted">
        {rank}
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[14px] font-semibold">
          {item.card.title}
        </span>
        <span className="truncate text-caption text-muted">
          <CardId className="mr-1.5">{item.card.identifier}</CardId>
          {getShortPlanReason(item)}
        </span>
      </span>
    </button>
  )
}
