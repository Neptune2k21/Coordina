import type * as React from "react"

import { cn } from "@/lib/utils"

const fieldControl =
  "w-full min-w-0 rounded-sm border border-line-control bg-surface px-3 text-body text-ink elevation-1 transition-[border-color,box-shadow] duration-(--dur-state) ease-out outline-none placeholder:text-muted focus-visible:border-moss focus-visible:shadow-(--focus-ring) disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldControl, "h-[42px] py-2", className)}
      {...props}
    />
  )
}

export { Input, fieldControl }
