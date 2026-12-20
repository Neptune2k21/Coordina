import type * as React from "react"

import { cn } from "@/lib/utils"

const tones = {
  neutral: "bg-tray text-ink-2",
  moss: "bg-moss-soft text-moss",
  prob: "bg-prob-soft text-prob",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
} as const

type Tone = keyof typeof tones

/** A soft pill naming a state in one or two words. Tones carry meaning; always pair them with a word. */
function Tag({
  className,
  tone = "neutral",
  dot = false,
  children,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone; dot?: boolean }) {
  return (
    <span
      data-slot="tag"
      data-tone={tone}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label whitespace-nowrap transition-colors duration-(--dur-state)",
        tones[tone],
        className
      )}
      {...props}
    >
      {dot ? (
        <i aria-hidden className="size-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  )
}

function Badge(props: React.ComponentProps<"span">) {
  return <Tag {...props} />
}

export { Badge, Tag }
export type { Tone }
