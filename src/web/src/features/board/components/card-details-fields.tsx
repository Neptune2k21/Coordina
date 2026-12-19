import { CalendarBlank, FlagPennant, Plus, X } from "@phosphor-icons/react"

import { Avatar } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { IconButton } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { SegmentedControl } from "@/components/ui/segmented-control"
import type { CardPanelForm } from "@/features/board/hooks/use-card-panel-form"
import { boardCardPriorities } from "@/features/board/model/board-constants"
import { shortDate } from "@/features/board/model/board-format"
import { cardSizeHints, cardSizes } from "@/features/board/model/card-size"
import { todayDateKey } from "@/features/board/model/dates"
import { cn } from "@/lib/utils"
import type { WorkspaceMember } from "@/types/workspace"

type CardDetailsFieldsProps = {
  form: CardPanelForm
  isReadOnly: boolean
  members: WorkspaceMember[]
}

const sizeOptions = cardSizes.map((size) => ({ value: size, label: size }))
const priorityOptions = boardCardPriorities.map((item) => ({
  value: item.value,
  label: item.label,
}))

const quietField =
  "w-full resize-none rounded-sm bg-transparent outline-none field-sizing-content placeholder:text-muted hover:bg-surface-2/70 focus-visible:bg-surface focus-visible:shadow-(--focus-ring) disabled:hover:bg-transparent"

/** The card's title and description, written in place. */
export function CardTextFields({
  form,
  isReadOnly,
}: Omit<CardDetailsFieldsProps, "members">) {
  return (
    <div className="-mx-2 -mt-3 grid gap-1">
      <textarea
        id="card-title"
        aria-label="Title"
        rows={1}
        value={form.title}
        disabled={isReadOnly}
        onChange={(event) => form.setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
          }
        }}
        className={cn(quietField, "px-2 py-1 font-display text-title-2")}
      />
      <textarea
        id="card-description"
        aria-label="Description"
        value={form.description}
        disabled={isReadOnly}
        placeholder={isReadOnly ? "No description" : "Add a description…"}
        onChange={(event) => form.setDescription(event.target.value)}
        className={cn(quietField, "min-h-16 px-2 py-1.5 text-body text-ink-2")}
      />
    </div>
  )
}

/** The card's properties, one per row: what it is, when, how big, who. */
export function CardDetailsFields({
  form,
  isReadOnly,
  members,
}: CardDetailsFieldsProps) {
  const {
    assigneeIds,
    calendarContainerRef,
    dueDate,
    milestoneCalendarContainerRef,
    error,
    milestoneDate,
    priority,
    setAssigneeIds,
    setPriority,
    setSize,
    size,
  } = form

  function closeOthers() {
    form.setIsLabelMenuOpen(false)
    form.setIsCalendarOpen(false)
    form.setIsMilestoneCalendarOpen(false)
  }

  return (
    <div className="grid gap-3">
      <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-3.5">
        <Property label="Priority" labelId="card-priority-label">
          <SegmentedControl
            aria-label="Priority"
            options={priorityOptions}
            value={priority}
            disabled={isReadOnly}
            onValueChange={setPriority}
            className="w-full max-w-[22rem]"
          />
        </Property>

        <Property label="Size" labelId="card-size-label">
          <SegmentedControl
            aria-label="Size"
            options={sizeOptions}
            value={size ?? ""}
            // Choosing the selected size again clears it.
            disabled={isReadOnly}
            onValueChange={(next) =>
              setSize(next === "" || next === size ? null : next)
            }
            className="w-full max-w-[22rem]"
          />
          <p className="mt-1 text-caption text-muted">
            {size ? cardSizeHints[size] : "Not sized yet"}
          </p>
        </Property>

        <Property label="Due date">
          <DateProperty
            containerRef={calendarContainerRef}
            icon={<CalendarBlank />}
            isOpen={form.isCalendarOpen}
            isReadOnly={isReadOnly}
            value={dueDate}
            emptyLabel="Pick a due date"
            valueLabel={dueDate ? shortDate(dueDate) : ""}
            clearLabel="Clear"
            onToggle={() => {
              const next = !form.isCalendarOpen
              closeOthers()
              form.setIsCalendarOpen(next)
            }}
            onChange={(date) => {
              form.setDueDate(date)
              form.setIsCalendarOpen(false)
            }}
          />
        </Property>

        <Property label="Milestone">
          <DateProperty
            containerRef={milestoneCalendarContainerRef}
            icon={<FlagPennant weight={milestoneDate ? "fill" : "regular"} />}
            isOpen={form.isMilestoneCalendarOpen}
            isReadOnly={isReadOnly}
            value={milestoneDate}
            emptyLabel="Mark as milestone"
            valueLabel={
              milestoneDate ? `Target ${shortDate(milestoneDate)}` : ""
            }
            clearLabel="Unmark"
            tone="prob"
            onToggle={() => {
              const next = !form.isMilestoneCalendarOpen
              closeOthers()
              form.setIsMilestoneCalendarOpen(next)
            }}
            onChange={(date) => {
              form.setMilestoneDate(date)
              form.setIsMilestoneCalendarOpen(false)
            }}
          />
          <p className="mt-1 text-caption text-muted">
            {milestoneDate
              ? "Forecast from this card and everything it depends on."
              : "A launch or a demo: forecast when its work is done."}
          </p>
        </Property>

        <Property label="Labels">
          <LabelsField
            form={form}
            isReadOnly={isReadOnly}
            onOpen={closeOthers}
          />
        </Property>

        <Property label="Owners" labelId="card-owners">
          <div className="flex flex-wrap gap-1.5">
            {members.map((member) => {
              const active = assigneeIds.includes(member.userId)
              const name = member.name ?? member.email ?? "Workspace member"

              return (
                <button
                  key={member.userId}
                  type="button"
                  aria-pressed={active}
                  disabled={isReadOnly}
                  className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-label text-ink-2 transition-colors duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-(--focus-ring) disabled:pointer-events-none aria-pressed:border-moss aria-pressed:bg-moss-soft aria-pressed:text-moss"
                  onClick={() =>
                    setAssigneeIds((current) =>
                      active
                        ? current.filter((id) => id !== member.userId)
                        : [...current, member.userId]
                    )
                  }
                >
                  <Avatar name={name} size="sm" decorative />
                  {name}
                </button>
              )
            })}
          </div>
        </Property>
      </dl>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function Property({
  label,
  labelId,
  children,
}: {
  label: string
  labelId?: string
  children: React.ReactNode
}) {
  return (
    <>
      <dt id={labelId} className="pt-2 text-label text-muted">
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </>
  )
}

function DateProperty({
  clearLabel,
  containerRef,
  emptyLabel,
  icon,
  isOpen,
  isReadOnly,
  onChange,
  onToggle,
  tone = "ink",
  value,
  valueLabel,
}: {
  clearLabel: string
  containerRef: React.RefObject<HTMLDivElement | null>
  emptyLabel: string
  icon: React.ReactNode
  isOpen: boolean
  isReadOnly: boolean
  onChange: (date: string) => void
  onToggle: () => void
  tone?: "ink" | "prob"
  value: string
  valueLabel: string
}) {
  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      <button
        type="button"
        disabled={isReadOnly}
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-sm px-2.5 text-body transition-colors duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-(--focus-ring) disabled:pointer-events-none [&_svg]:size-4",
          value
            ? tone === "prob"
              ? "font-mono text-data text-prob"
              : "font-mono text-data text-ink"
            : "text-muted"
        )}
      >
        {icon}
        {value ? valueLabel : emptyLabel}
      </button>
      {value && !isReadOnly ? (
        <IconButton
          label={clearLabel}
          size="sm"
          icon={<X />}
          onClick={() => onChange("")}
        />
      ) : null}
      {isOpen ? (
        <Calendar
          value={value}
          minValue={todayDateKey()}
          className="absolute top-full left-0 z-20 mt-1 w-[288px] animate-menu-in"
          onChange={(date) => onChange(date ?? "")}
        />
      ) : null}
    </div>
  )
}

function LabelsField({
  form,
  isReadOnly,
  onOpen,
}: {
  form: CardPanelForm
  isReadOnly: boolean
  onOpen: () => void
}) {
  const {
    addLabel,
    canCreateLabel,
    isLabelMenuOpen,
    labelInput,
    labelMenuContainerRef,
    labelSuggestions,
    labels,
    normalizedLabelInput,
    setLabelInput,
    setLabels,
    toggleLabel,
  } = form

  return (
    <div
      ref={labelMenuContainerRef}
      className="relative flex min-h-9 flex-wrap items-center gap-1.5"
    >
      {labels.map((label) => (
        <Tag key={label} tone="neutral" className="pr-1">
          {label}
          {!isReadOnly ? (
            <button
              type="button"
              aria-label={`Remove ${label}`}
              className="grid size-4 place-items-center rounded-full text-muted outline-none hover:bg-ink/10 hover:text-ink focus-visible:shadow-(--focus-ring)"
              onClick={() =>
                setLabels((current) =>
                  current.filter((candidate) => candidate !== label)
                )
              }
            >
              <X className="size-3" weight="bold" />
            </button>
          ) : null}
        </Tag>
      ))}
      {isReadOnly ? (
        labels.length === 0 ? (
          <span className="pt-2 text-body text-muted">None</span>
        ) : null
      ) : (
        <input
          id="card-labels"
          aria-label="Labels"
          value={labelInput}
          placeholder={labels.length > 0 ? "Add" : "Add a label"}
          onChange={(event) => setLabelInput(event.target.value)}
          onFocus={() => {
            onOpen()
            form.setIsLabelMenuOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault()
              addLabel()
            } else if (event.key === "Escape" && isLabelMenuOpen) {
              event.stopPropagation()
              form.setIsLabelMenuOpen(false)
            }
          }}
          className="h-9 min-w-24 flex-1 rounded-sm bg-transparent px-2.5 text-body outline-none placeholder:text-muted hover:bg-surface-2 focus-visible:bg-surface focus-visible:shadow-(--focus-ring)"
        />
      )}
      {isLabelMenuOpen &&
      !isReadOnly &&
      (labelSuggestions.length > 0 || canCreateLabel) ? (
        <div
          role="listbox"
          aria-label="Labels to add"
          className="absolute top-full right-0 left-0 z-30 mt-1 grid animate-menu-in gap-0.5 rounded-md border border-line bg-surface p-1.5 elevation-2"
        >
          {labelSuggestions.map((label) => (
            <button
              key={label}
              type="button"
              role="option"
              aria-selected={false}
              className="flex h-8 items-center justify-between rounded-sm px-2 text-left text-body outline-none hover:bg-surface-2 focus-visible:bg-surface-2"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => toggleLabel(label)}
            >
              {label}
              <Plus className="size-3.5 text-muted" />
            </button>
          ))}
          {canCreateLabel ? (
            <button
              type="button"
              role="option"
              aria-selected={false}
              className="flex h-8 items-center gap-2 rounded-sm px-2 text-left text-body text-moss outline-none hover:bg-surface-2 focus-visible:bg-surface-2"
              onMouseDown={(event) => event.preventDefault()}
              onClick={addLabel}
            >
              <Plus className="size-3.5" />
              Create “{normalizedLabelInput}”
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
