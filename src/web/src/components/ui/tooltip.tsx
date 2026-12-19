import type * as React from "react"
import { Tooltip as TooltipPrimitive } from "radix-ui"

import { Kbd } from "@/components/ui/kbd"

function TooltipProvider({
  delayDuration = 300,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
}

/** One short line after a hover or on keyboard focus. Never the only copy of important information. */
function Tooltip({
  label,
  shortcut,
  side = "top",
  children,
}: {
  label: React.ReactNode
  shortcut?: string
  side?: "top" | "bottom" | "left" | "right"
  children: React.ReactElement
}) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          className="z-50 inline-flex animate-fade-in items-center gap-2 rounded-sm bg-ink px-2.5 py-1.5 text-caption font-semibold text-bg"
        >
          {label}
          {shortcut ? <Kbd tone="inverse">{shortcut}</Kbd> : null}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

export { Tooltip, TooltipProvider }
