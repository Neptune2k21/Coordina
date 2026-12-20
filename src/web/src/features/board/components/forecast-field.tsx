import { ArrowsHorizontal } from "@phosphor-icons/react"
import { useMemo, useRef, useState } from "react"

import { addDays } from "@/features/board/model/forecast-dots"
import { shortDate } from "@/features/board/model/board-format"
import { cn } from "@/lib/utils"

type ForecastFieldProps = {
  /** Finish day of each dot, in days from today. */
  dots: readonly number[]
  targetDay: number
  onTargetChange: (day: number) => void
  today: string
  height?: number
  /** Keeps the axis reaching this day when the dots end sooner. */
  lastDay?: number
}

const maxColumns = 46

/** Every dot is a future: moss when it lands by the target, lilac after. Drag the target to see the odds move. */
export function ForecastField({
  dots,
  targetDay,
  onTargetChange,
  today,
  height = 200,
  lastDay = 0,
}: ForecastFieldProps) {
  const field = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const start = Math.min(0, ...dots)
  const end = Math.max(lastDay, targetDay, ...dots) + 2
  const step = Math.max(1, Math.ceil((end - start + 1) / maxColumns))
  const columns = Math.ceil((end - start + 1) / step)
  const columnOf = (day: number) => Math.floor((day - start) / step)
  const xOf = (column: number) => ((column + 0.5) / columns) * 100

  const levels = useMemo(() => {
    const counts = new Array<number>(columns).fill(0)
    const order = dots
      .map((day, index) => ({ day, index }))
      .sort((a, b) => a.day - b.day || a.index - b.index)
    const level = new Array<number>(dots.length)
    for (const { day, index } of order) {
      level[index] = counts[columnOf(day)]++
    }
    return { level, max: Math.max(1, ...counts) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dots, columns, start, step])

  const gap = Math.min(11.5, (height - 70) / levels.max)
  const ticks = Array.from({ length: 6 }, (_, i) =>
    Math.round((i / 5) * (columns - 1))
  )

  function dayAt(clientX: number) {
    const rect = field.current?.getBoundingClientRect()
    if (!rect) return targetDay
    const column = Math.floor(((clientX - rect.left) / rect.width) * columns)
    return Math.min(end, Math.max(0, start + column * step))
  }

  function moveTo(day: number) {
    if (day !== targetDay) onTargetChange(day)
  }

  return (
    <div className="pt-9" style={{ height }}>
      <div
        ref={field}
        className={cn(
          "[container-type:inline-size] relative h-full cursor-ew-resize touch-pan-y select-none",
          isDragging && "[&_[data-target]]:duration-75"
        )}
        onPointerDown={(event) => {
          setIsDragging(true)
          event.currentTarget.setPointerCapture(event.pointerId)
          moveTo(dayAt(event.clientX))
        }}
        onPointerMove={(event) => isDragging && moveTo(dayAt(event.clientX))}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
      >
        <div className="absolute inset-x-0 bottom-6 h-px bg-line" />
        {dots.map((day, index) => (
          <span
            key={index}
            aria-hidden
            className={cn(
              "absolute bottom-[30px] left-0 -ml-[4.5px] size-[9px] rounded-full transition-[transform,background-color,opacity] duration-(--dur-move) ease-spring-soft",
              day > targetDay ? "bg-prob opacity-85" : "bg-moss"
            )}
            style={{
              transform: `translate(calc(${xOf(columnOf(day))} * 1cqw), ${-levels.level[index] * gap}px)`,
              transitionDelay: `${(index % 40) * 5}ms`,
            }}
          />
        ))}
        {ticks.map((column) => (
          <span
            key={column}
            aria-hidden
            className="absolute bottom-0 left-0 -translate-x-1/2 font-mono text-data-sm whitespace-nowrap text-muted"
            style={{ left: `${xOf(column)}%` }}
          >
            {shortDate(addDays(today, start + column * step))}
          </span>
        ))}
        <div
          data-target
          className="absolute -top-8 bottom-6 left-0 z-10 w-0 transition-transform duration-(--dur-state) ease-spring-soft"
          style={{
            transform: `translateX(calc(${((columnOf(targetDay) + 1) / columns) * 100} * 1cqw))`,
          }}
        >
          <span className="absolute top-7 bottom-0 -left-px border-l-2 border-dashed border-ink/40" />
          <button
            type="button"
            role="slider"
            aria-label="Target date"
            aria-valuemin={0}
            aria-valuemax={end}
            aria-valuenow={targetDay}
            aria-valuetext={shortDate(addDays(today, targetDay))}
            onKeyDown={(event) => {
              const delta =
                event.key === "ArrowLeft" || event.key === "ArrowDown"
                  ? -1
                  : event.key === "ArrowRight" || event.key === "ArrowUp"
                    ? 1
                    : 0
              if (delta) {
                event.preventDefault()
                moveTo(Math.max(0, targetDay + delta))
              }
            }}
            className="absolute top-0 left-0 inline-flex -translate-x-1/2 cursor-grab items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-caption font-semibold whitespace-nowrap text-bg shadow-(--shadow-1) transition-[scale] duration-(--dur-press) ease-spring outline-none hover:scale-105 focus-visible:shadow-(--focus-ring) active:cursor-grabbing"
          >
            <ArrowsHorizontal className="size-3" weight="bold" />
            {shortDate(addDays(today, targetDay))}
          </button>
        </div>
      </div>
    </div>
  )
}

/** A tiny version for a milestone row: stacks of dots, the target as a dashed line. */
export function MiniForecast({
  dots,
  targetDay,
}: {
  dots: readonly number[]
  targetDay: number
}) {
  const start = Math.min(0, ...dots)
  const end = Math.max(targetDay, ...dots) + 1
  const columns = 18
  const step = Math.max(1, Math.ceil((end - start + 1) / columns))
  const counts = new Array<number>(columns).fill(0)
  for (const day of dots)
    counts[Math.min(columns - 1, Math.floor((day - start) / step))]++
  const peak = Math.max(1, ...counts)
  const targetColumn = Math.floor((targetDay - start) / step)

  return (
    <svg
      viewBox={`0 0 ${columns * 4} 26`}
      aria-hidden
      className="h-[26px] w-[72px] shrink-0"
    >
      {counts.map((count, column) =>
        Array.from({ length: Math.round((count / peak) * 6) }, (_, level) => (
          <circle
            key={`${column}-${level}`}
            cx={column * 4 + 2}
            cy={23 - level * 4}
            r={1.5}
            className={column > targetColumn ? "fill-prob" : "fill-moss"}
          />
        ))
      )}
      <line
        x1={(targetColumn + 1) * 4}
        x2={(targetColumn + 1) * 4}
        y1={1}
        y2={26}
        className="stroke-ink/45"
        strokeDasharray="2 2"
      />
    </svg>
  )
}
