import type * as React from "react"

import { cn } from "@/lib/utils"

const columns = [1, 2, 4, 6, 7, 6, 4, 3, 2, 1]

/** A small distribution of dots dropping into place, a headline and one action. */
function EmptyState({
  title,
  body,
  action,
  compact = false,
  className,
}: {
  title: string
  body?: React.ReactNode
  action?: React.ReactNode
  compact?: boolean
  className?: string
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "mx-auto grid max-w-[420px] justify-items-center gap-2 text-center",
        compact ? "px-4 py-6" : "px-6 py-10",
        className
      )}
    >
      <svg viewBox="0 0 120 64" aria-hidden className="mb-2 h-16 w-[120px]">
        {columns.map((count, column) =>
          Array.from({ length: count }, (_, row) => (
            <circle
              key={`${column}-${row}`}
              cx={9 + column * 11.4}
              cy={58 - row * 8}
              r="3.2"
              className={cn(
                "animate-rise opacity-55",
                column > 6 ? "fill-prob" : "fill-moss"
              )}
              style={{
                animationDelay: `${(column * 7 + row) * 12}ms`,
                animationFillMode: "both",
              }}
            />
          ))
        )}
      </svg>
      <h3 className="font-display text-title-2">{title}</h3>
      {body ? <p className="text-body text-ink-2">{body}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}

export { EmptyState }
