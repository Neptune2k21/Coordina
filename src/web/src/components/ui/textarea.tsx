import type * as React from "react"

import { fieldControl } from "@/components/ui/input"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldControl, "min-h-24 resize-y py-2.5", className)}
      {...props}
    />
  )
}

export { Textarea }
