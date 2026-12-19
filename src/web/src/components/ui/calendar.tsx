import { CaretLeft, CaretRight } from "@phosphor-icons/react"
import { useMemo, useState } from "react"

import { IconButton } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { uiLocale } from "@/lib/locale"

type CalendarProps = {
  value?: string | null
  onChange: (value: string | null) => void
  minValue?: string
  className?: string
}

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export function Calendar({
  value,
  onChange,
  minValue,
  className,
}: CalendarProps) {
  const selected = value ? fromDateKey(value) : null
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const base = selected ?? new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const days = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth])
  const today = toDateKey(new Date())

  function shiftMonth(delta: number) {
    setVisibleMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + delta, 1)
    )
  }

  return (
    <div
      className={cn(
        "rounded-md border border-line bg-surface p-2.5 text-ink elevation-2",
        className
      )}
    >
      <div className="mb-2 flex h-8 items-center justify-between gap-2">
        <IconButton
          type="button"
          size="sm"
          label="Previous month"
          icon={<CaretLeft />}
          onClick={() => shiftMonth(-1)}
        />
        <div className="min-w-0 flex-1 truncate text-center text-body-strong">
          {visibleMonth.toLocaleDateString(uiLocale, {
            month: "long",
            year: "numeric",
          })}
        </div>
        <IconButton
          type="button"
          size="sm"
          label="Next month"
          icon={<CaretRight />}
          onClick={() => shiftMonth(1)}
        />
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {weekdays.map((weekday) => (
          <div
            key={weekday}
            className="grid h-6 place-items-center text-caption text-muted"
          >
            {weekday}
          </div>
        ))}
        {days.map((day) => {
          const key = toDateKey(day.date)
          const isSelected = key === value
          const isDisabled = minValue ? key < minValue : false
          const isToday = key === today

          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "grid aspect-square min-h-8 place-items-center rounded-sm font-mono text-data-sm transition-colors duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-(--focus-ring)",
                !day.isCurrentMonth && "text-muted",
                isToday && "font-bold text-moss",
                isDisabled &&
                  "cursor-not-allowed text-muted/50 hover:bg-transparent",
                isSelected && "bg-moss text-on-moss hover:bg-moss"
              )}
              disabled={isDisabled}
              onClick={() => onChange(isSelected ? null : key)}
            >
              {day.date.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function buildMonthGrid(month: Date) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const start = new Date(firstDay)
  start.setDate(firstDay.getDate() - startOffset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)

    return {
      date,
      isCurrentMonth: date.getMonth() === month.getMonth(),
    }
  })
}

function fromDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}
