import type * as React from "react"

import { cn } from "@/lib/utils"

const paddings = { lg: "p-6 max-sm:p-5", md: "p-4", none: "p-0" } as const

/** Frosted glass for the top-level blocks of a page. Never nest panels. */
function Panel({
  className,
  padding = "lg",
  ...props
}: React.ComponentProps<"section"> & { padding?: keyof typeof paddings }) {
  return (
    <section
      data-slot="panel"
      className={cn("rounded-xl text-ink glass", paddings[padding], className)}
      {...props}
    />
  )
}

export { Panel }
