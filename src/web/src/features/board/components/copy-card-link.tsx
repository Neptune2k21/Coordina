import { Check, LinkSimple } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { toast } from "@/lib/toast"
import type { BoardCard } from "@/types/task"

/** The card's identifier; a click copies a link that opens the card. */
export function CopyCardLink({
  card,
  projectId,
}: {
  card: BoardCard
  projectId: string
}) {
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    if (!isCopied) return
    const timer = window.setTimeout(() => setIsCopied(false), 1400)
    return () => window.clearTimeout(timer)
  }, [isCopied])

  async function copy() {
    const link = new URL(`/app/projects/${projectId}`, window.location.origin)
    link.searchParams.set("card", card.id)
    try {
      await navigator.clipboard.writeText(link.href)
      setIsCopied(true)
    } catch {
      toast({ message: "The link could not be copied." })
    }
  }

  const Icon = isCopied ? Check : LinkSimple

  return (
    <button
      type="button"
      aria-label={`Copy the link to ${card.identifier}`}
      title="Copy link"
      onClick={() => void copy()}
      className="group/link -ml-1.5 inline-flex h-6 items-center gap-1 rounded-sm px-1.5 font-mono text-data text-ink-2 transition-[background-color,color,scale] duration-(--dur-press) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) active:scale-[0.97]"
    >
      {card.identifier}
      <Icon
        key={String(isCopied)}
        aria-hidden
        weight="bold"
        className={
          isCopied
            ? "size-3.5 animate-pop text-moss"
            : "size-3.5 text-muted opacity-0 transition-opacity duration-(--dur-state) group-hover/link:opacity-100 group-focus-visible/link:opacity-100"
        }
      />
      <span role="status" className="sr-only">
        {isCopied ? "Link copied" : ""}
      </span>
    </button>
  )
}
