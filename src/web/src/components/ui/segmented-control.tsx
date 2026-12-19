import { useRef } from "react"
import type * as React from "react"

import { cn } from "@/lib/utils"

type Option<V extends string> = {
  value: V
  label: React.ReactNode
  icon?: React.ReactNode
}

type SegmentedControlProps<V extends string> = {
  options: ReadonlyArray<Option<V>>
  value: V
  onValueChange: (value: V) => void
  "aria-label": string
  stacked?: boolean
  disabled?: boolean
  className?: string
}

/** Two to six exclusive options in a tray; a white thumb slides to the choice. One tab stop, arrows move. */
function SegmentedControl<V extends string>({
  options,
  value,
  onValueChange,
  stacked = false,
  disabled = false,
  className,
  ...props
}: SegmentedControlProps<V>) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const index = options.findIndex((option) => option.value === value)

  function move(next: number) {
    const target = (next + options.length) % options.length
    onValueChange(options[target].value)
    buttons.current[target]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={props["aria-label"]}
      data-slot="segmented-control"
      className={cn("relative grid rounded-md bg-tray p-[3px]", className)}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {index >= 0 ? (
        <span
          aria-hidden
          className="absolute top-[3px] bottom-[3px] left-[3px] rounded-[11px] bg-surface elevation-1 transition-transform duration-(--dur-move) ease-spring-soft"
          style={{
            width: `calc((100% - 6px) / ${options.length})`,
            transform: `translateX(${index * 100}%)`,
          }}
        />
      ) : null}
      {options.map((option, i) => (
        <button
          key={option.value}
          ref={(element) => {
            buttons.current[i] = element
          }}
          type="button"
          role="radio"
          disabled={disabled}
          aria-checked={i === index}
          tabIndex={i === Math.max(index, 0) ? 0 : -1}
          onClick={() => onValueChange(option.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowDown") {
              event.preventDefault()
              move(i + 1)
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
              event.preventDefault()
              move(i - 1)
            }
          }}
          className={cn(
            "relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[11px] px-2.5 text-label text-muted transition-colors duration-(--dur-state) outline-none focus-visible:shadow-(--focus-ring) disabled:pointer-events-none disabled:opacity-60 aria-checked:text-ink",
            stacked && "flex-col gap-1 py-2"
          )}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  )
}

export { SegmentedControl }
export type { Option as SegmentedOption }
