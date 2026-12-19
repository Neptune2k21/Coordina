import {
  CaretRight,
  Scissors,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"

import { Tag, type Tone } from "@/components/ui/badge"
import { Button, IconButton } from "@/components/ui/button"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { BoardCalibrationSummary } from "@/features/board/components/board-calibration-summary"
import {
  ForecastField,
  MiniForecast,
} from "@/features/board/components/forecast-field"
import { MilestoneScopeDialog } from "@/features/board/components/milestone-scope-dialog"
import { MilestoneStaffingDialog } from "@/features/board/components/milestone-staffing-dialog"
import type { MilestoneScopeActions } from "@/features/board/hooks/use-milestone-scope"
import type { MilestoneStaffingActions } from "@/features/board/hooks/use-milestone-staffing"
import { shortDate } from "@/features/board/model/board-format"
import { todayDateKey } from "@/features/board/model/dates"
import {
  addDays,
  chanceBy,
  daysBetween,
  forecastCurve,
  forecastDots,
} from "@/features/board/model/forecast-dots"
import { canProposeScope } from "@/features/board/model/milestone-scope"
import { canOptimizeStaffing } from "@/features/board/model/milestone-staffing"
import {
  describeDriver,
  describeSlip,
  describeUnsized,
  milestoneStatusLabels,
  orderMilestones,
} from "@/features/board/model/milestones"
import { cn } from "@/lib/utils"
import type {
  BoardLearning,
  BoardMilestone,
  BoardMilestoneStatus,
} from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

const collapsedCount = 3
const onTrackAt = 0.85

const statusTone: Record<BoardMilestoneStatus, Tone> = {
  ON_TRACK: "moss",
  AT_RISK: "prob",
  LATE: "prob",
  OVERDUE: "danger",
  COMPLETED: "moss",
}

type BoardMilestoneBannerProps = {
  milestones: BoardMilestone[]
  learning?: BoardLearning | null
  onSelectCard: (cardId: string) => void
  onSaveTarget?: (milestone: BoardMilestone, date: string) => Promise<void>
  scopeActions?: MilestoneScopeActions | null
  staffingActions?: MilestoneStaffingActions | null
  members?: WorkspaceMember[]
  isReadOnly?: boolean
}

function useForecast(milestone: BoardMilestone) {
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

function percent(share: number) {
  return Math.round(share * 100)
}

/** The project's milestones on one line each; a click opens the full forecast. */
export function BoardMilestoneBanner({
  milestones,
  learning = null,
  onSelectCard,
  onSaveTarget,
  scopeActions = null,
  staffingActions = null,
  members = [],
  isReadOnly = false,
}: BoardMilestoneBannerProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [scoping, setScoping] = useState<BoardMilestone | null>(null)
  const [staffing, setStaffing] = useState<BoardMilestone | null>(null)

  if (milestones.length === 0) {
    return null
  }

  const ordered = orderMilestones(milestones)
  const visible = isExpanded ? ordered : ordered.slice(0, collapsedCount)
  const open = milestones.find((milestone) => milestone.cardId === openId)

  return (
    <section aria-label="Milestones" className="grid shrink-0 gap-1.5">
      {visible.map((milestone) => (
        <MilestoneRow
          key={milestone.cardId}
          milestone={milestone}
          onOpen={() => setOpenId(milestone.cardId)}
          onProposeScope={scopeActions ? setScoping : null}
          onOptimizeStaffing={staffingActions ? setStaffing : null}
        />
      ))}
      {ordered.length > collapsedCount ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="justify-self-start"
          onClick={() => setIsExpanded((current) => !current)}
        >
          {isExpanded
            ? "Show fewer milestones"
            : `Show all ${ordered.length} milestones`}
        </Button>
      ) : null}
      {learning ? <BoardCalibrationSummary learning={learning} /> : null}
      {open ? (
        <MilestoneForecastSheet
          milestone={open}
          isReadOnly={isReadOnly}
          onClose={() => setOpenId(null)}
          onSelectCard={(cardId) => {
            setOpenId(null)
            onSelectCard(cardId)
          }}
          onSaveTarget={onSaveTarget}
          onProposeScope={scopeActions ? setScoping : null}
          onOptimizeStaffing={staffingActions ? setStaffing : null}
        />
      ) : null}
      {scoping && scopeActions ? (
        <MilestoneScopeDialog
          milestone={scoping}
          actions={scopeActions}
          isReadOnly={isReadOnly}
          onClose={() => setScoping(null)}
        />
      ) : null}
      {staffing && staffingActions ? (
        <MilestoneStaffingDialog
          milestone={staffing}
          members={members}
          actions={staffingActions}
          isReadOnly={isReadOnly}
          onClose={() => setStaffing(null)}
        />
      ) : null}
    </section>
  )
}

type MilestoneActionsProps = {
  milestone: BoardMilestone
  onProposeScope: ((milestone: BoardMilestone) => void) | null
  onOptimizeStaffing: ((milestone: BoardMilestone) => void) | null
}

function MilestoneActions({
  milestone,
  onProposeScope,
  onOptimizeStaffing,
}: MilestoneActionsProps) {
  return (
    <>
      {onOptimizeStaffing && canOptimizeStaffing(milestone.status) ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => onOptimizeStaffing(milestone)}
        >
          <UsersThree />
          Optimize the plan
        </Button>
      ) : null}
      {onProposeScope && canProposeScope(milestone.status) ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => onProposeScope(milestone)}
        >
          <Scissors />
          Propose a scope
        </Button>
      ) : null}
    </>
  )
}

function MilestoneRow({
  milestone,
  onOpen,
  ...actions
}: MilestoneActionsProps & { onOpen: () => void }) {
  const { dots, targetDay } = useForecast(milestone)
  const unsized = describeUnsized(milestone)
  const isGood = (milestone.onTime ?? 0) >= onTrackAt

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md border border-line bg-surface px-3.5 py-2 elevation-1">
      {dots.length > 0 ? (
        <MiniForecast dots={dots} targetDay={targetDay} />
      ) : null}
      <button
        type="button"
        onClick={onOpen}
        className="min-w-0 truncate rounded-sm text-body-strong outline-none hover:underline focus-visible:shadow-(--focus-ring)"
      >
        {milestone.title}
      </button>
      {milestone.onTime !== null && milestone.status !== "COMPLETED" ? (
        <span className="text-[14px] whitespace-nowrap text-ink-2">
          <b
            className={cn(
              "font-display text-title-3",
              isGood ? "text-moss" : "text-prob"
            )}
          >
            {percent(milestone.onTime)}%
          </b>{" "}
          by {shortDate(milestone.targetDate)}
        </span>
      ) : (
        <span className="text-caption text-muted">
          target {shortDate(milestone.targetDate)}
        </span>
      )}
      {milestone.forecastDate ? (
        <span className="font-mono text-data whitespace-nowrap text-muted">
          likely {shortDate(milestone.forecastDate)}
          {milestone.commitDate
            ? ` · safe bet ${shortDate(milestone.commitDate)}`
            : ""}
        </span>
      ) : null}
      <Tag tone={statusTone[milestone.status]} dot>
        {milestoneStatusLabels[milestone.status]}
      </Tag>
      {unsized ? (
        <span className="inline-flex items-center gap-1 text-caption text-warn">
          <WarningCircle className="size-3.5" weight="fill" />
          {unsized}
        </span>
      ) : null}
      <span className="ml-auto flex items-center gap-1">
        <MilestoneActions milestone={milestone} {...actions} />
        <IconButton
          label={`Open the forecast of ${milestone.title}`}
          size="sm"
          icon={<CaretRight />}
          onClick={onOpen}
        />
      </span>
    </div>
  )
}

function MilestoneForecastSheet({
  milestone,
  isReadOnly,
  onClose,
  onSelectCard,
  onSaveTarget,
  ...actions
}: MilestoneActionsProps & {
  milestone: BoardMilestone
  isReadOnly: boolean
  onClose: () => void
  onSelectCard: (cardId: string) => void
  onSaveTarget?: (milestone: BoardMilestone, date: string) => Promise<void>
}) {
  const { today, curve, dots, targetDay } = useForecast(milestone)
  const [draftDay, setDraftDay] = useState(targetDay)
  const [isSaving, setIsSaving] = useState(false)
  const isMoved = draftDay !== targetDay
  const share =
    !isMoved && milestone.onTime !== null
      ? milestone.onTime
      : curve
        ? chanceBy(curve, draftDay)
        : null
  const isGood = share !== null && share >= onTrackAt
  const slip = describeSlip(milestone.slipDays ?? null)
  const unsized = describeUnsized(milestone)
  const draftDate = addDays(today, draftDay)

  return (
    <Sheet open onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        kicker="Milestone"
        title={milestone.title}
        className="w-[min(680px,calc(100%-1.5rem))]"
      >
        {curve && share !== null ? (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              <p
                aria-live="polite"
                className={cn(
                  "font-display text-figure tabular-nums transition-colors duration-(--dur-state)",
                  isGood ? "text-moss" : "text-prob"
                )}
              >
                {percent(share)}
                <span className="ml-0.5 text-[0.45em] tracking-[-0.02em]">
                  %
                </span>
              </p>
              <p className="mb-1.5 max-w-[20ch] text-body-lg text-ink-2">
                chance to ship by{" "}
                <strong className="text-ink">{shortDate(draftDate)}</strong>
              </p>
              <dl className="mb-1.5 ml-auto flex flex-wrap gap-6">
                <Stat label="Likely" value={milestone.forecastDate} />
                <Stat label="Safe bet" value={milestone.commitDate} />
                <div className="grid gap-0.5">
                  <dt className="text-caption text-muted">Cards left</dt>
                  <dd className="font-mono text-data">
                    {milestone.openCardCount}
                  </dd>
                </div>
              </dl>
            </div>
            <ForecastField
              dots={dots}
              targetDay={draftDay}
              onTargetChange={setDraftDay}
              today={today}
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-muted">
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2 rounded-full bg-moss" />
                Done by the target
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2 rounded-full bg-prob" />
                Later
              </span>
              <span>Each dot is one of {dots.length} likely futures.</span>
            </div>
            {isMoved && onSaveTarget && !isReadOnly ? (
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-surface-2 p-3">
                <span className="text-body text-ink-2">
                  {percent(share)}% chance by {shortDate(draftDate)}, instead of{" "}
                  {percent(milestone.onTime ?? 0)}% by{" "}
                  {shortDate(milestone.targetDate)}.
                </span>
                <span className="ml-auto flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDraftDay(targetDay)}
                  >
                    Keep {shortDate(milestone.targetDate)}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={isSaving}
                    onClick={() => {
                      setIsSaving(true)
                      void onSaveTarget(milestone, draftDate).finally(() =>
                        setIsSaving(false)
                      )
                    }}
                  >
                    Move the target to {shortDate(draftDate)}
                  </Button>
                </span>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-body text-ink-2">
            {unsized ??
              "Size the cards of this milestone to see when it will be done."}
          </p>
        )}

        {slip || unsized ? (
          <p className="text-body text-ink-2">
            {[slip, unsized].filter(Boolean).join(". ")}.
          </p>
        ) : null}

        {milestone.drivers.length > 0 ? (
          <section className="grid gap-2" aria-labelledby="forecast-drivers">
            <h3 id="forecast-drivers" className="text-label text-ink-2">
              What drives the date
            </h3>
            <ul className="grid gap-1">
              {milestone.drivers.map((driver) => (
                <li key={driver.cardId}>
                  <button
                    type="button"
                    title={describeDriver(driver)}
                    onClick={() => onSelectCard(driver.cardId)}
                    className="flex min-h-10 w-full items-center gap-2.5 rounded-sm bg-surface-2 px-3 text-left text-body outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {driver.title}
                    </span>
                    <span className="text-caption text-muted">
                      {describeDriver(driver)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <MilestoneActions milestone={milestone} {...actions} />
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => onSelectCard(milestone.cardId)}
          >
            Open the milestone card
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Stat({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="font-mono text-data">{value ? shortDate(value) : "—"}</dd>
    </div>
  )
}
