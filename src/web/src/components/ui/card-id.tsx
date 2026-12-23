import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** What people call a card, WEB-12, quiet beside its title. */
export function CardId({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "shrink-0 font-mono text-data-sm whitespace-nowrap text-muted",
        className
      )}
      {...props}
    />
  )
}
