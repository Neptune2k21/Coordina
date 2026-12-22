import type * as React from "react"

import { cn } from "@/lib/utils"

type CheckboxProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label?: React.ReactNode
}

/** A round check that fills with moss and draws its tick. It marks work as done; settings use Switch. */
function Checkbox({
  checked,
  onCheckedChange,
  label,
  className,
  ...props
}: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      data-slot="checkbox"
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group/check inline-flex items-center gap-2.5 rounded-full text-left text-body text-ink outline-none focus-visible:shadow-(--focus-ring) disabled:cursor-not-allowed",
        className
      )}
      {...props}
    >
      <svg
        viewBox="0 0 22 22"
        aria-hidden
        className="size-[22px] shrink-0 overflow-visible transition-transform duration-(--dur-press) ease-spring group-active/check:scale-[0.84] group-disabled/check:opacity-45"
      >
        <circle
          cx="11"
          cy="11"
          r="9.5"
          strokeWidth="1.6"
          className="fill-transparent stroke-line-control transition-[fill,stroke] duration-(--dur-state) group-enabled/check:group-hover/check:stroke-moss group-aria-checked/check:fill-moss group-aria-checked/check:stroke-moss"
        />
        <path
          d="M7 11.4 L9.8 14 L15 8.4"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="14"
          className="stroke-on-moss transition-[stroke-dashoffset] delay-[60ms] duration-(--dur-state) ease-out [stroke-dashoffset:14] group-aria-checked/check:[stroke-dashoffset:0]"
        />
      </svg>
      {label ? (
        <span className="transition-colors duration-(--dur-state) group-aria-checked/check:text-muted group-aria-checked/check:line-through group-aria-checked/check:decoration-line-control">
          {label}
        </span>
      ) : null}
    </button>
  )
}

export { Checkbox }
