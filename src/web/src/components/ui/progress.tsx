import { cn } from "@/lib/utils"

const fills = {
  moss: "bg-linear-to-r from-moss to-moss-hi",
  prob: "bg-prob",
  warn: "bg-warn",
} as const

/** A thin bar for a known amount of done work. Never for probability: that is the forecast's job. */
function Progress({
  value,
  max = 100,
  tone = "moss",
  label,
  detail,
  className,
}: {
  value: number
  max?: number
  tone?: keyof typeof fills
  label?: string
  detail?: string
  className?: string
}) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100))

  return (
    <div className={cn("grid gap-1.5", className)} data-slot="progress">
      {label || detail ? (
        <div className="flex justify-between gap-3 text-label text-ink-2">
          <span>{label}</span>
          <span className="font-mono font-normal text-muted">{detail}</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        className="h-2 overflow-hidden rounded-full bg-tray shadow-[inset_0_0_0_1px_var(--line)]"
      >
        <span
          className={cn(
            "block h-full rounded-full transition-[width] duration-(--dur-move) ease-spring-soft",
            fills[tone]
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

export { Progress }
