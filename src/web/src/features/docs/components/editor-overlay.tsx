import type { ReactNode } from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"

/**
 * A panel pinned to the viewport at a point, kept inside it. `above` puts it
 * over the point instead of under it.
 */
export function FloatingPanel({
  left,
  top,
  above = false,
  className,
  children,
  label,
}: {
  left: number
  top: number
  above?: boolean
  className?: string
  children: ReactNode
  label: string
}) {
  const margin = 12
  const x = Math.min(Math.max(left, margin), window.innerWidth - margin)

  return createPortal(
    <div
      role="dialog"
      aria-label={label}
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault()
      }}
      style={{
        left: x,
        top,
        transform: above ? "translate(-50%, -100%)" : "translateX(-50%)",
      }}
      className={cn(
        "fixed z-50 animate-menu-in rounded-md border border-line bg-surface text-ink elevation-2",
        className
      )}
    >
      {children}
    </div>,
    document.body
  )
}
