import type * as React from "react"

import { cn } from "@/lib/utils"

function Kbd({
  className,
  tone = "default",
  ...props
}: React.ComponentProps<"kbd"> & { tone?: "default" | "inverse" }) {
  return (
    <kbd
      className={cn(
        "font-mono text-data-sm",
        tone === "inverse" ? "text-bg/70" : "text-muted",
        className
      )}
      {...props}
    />
  )
}

export { Kbd }
