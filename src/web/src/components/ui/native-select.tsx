import type * as React from "react"
import { CaretUpDown } from "@phosphor-icons/react"

import { fieldControl } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** A native select dressed like the inputs, so phones and screen readers keep their own picker. */
function NativeSelect({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative flex items-center">
      <select
        data-slot="native-select"
        className={cn(
          fieldControl,
          "h-[42px] cursor-pointer appearance-none pr-10",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <CaretUpDown
        className="pointer-events-none absolute right-3 size-4 text-muted"
        aria-hidden
      />
    </div>
  )
}

export { NativeSelect }
