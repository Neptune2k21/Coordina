import type * as React from "react"

import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "animate-shimmer rounded-sm bg-[linear-gradient(90deg,var(--tray)_0%,var(--surface-2)_45%,var(--tray)_90%)] bg-size-[300%_100%]",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
