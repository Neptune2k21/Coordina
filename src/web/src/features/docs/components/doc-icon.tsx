import {
  File,
  Folder,
  FolderOpen,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react"
import { Popover } from "radix-ui"
import { useState } from "react"

import { docIconOf, searchDocIcons } from "@/features/docs/model/doc-icons"
import { cn } from "@/lib/utils"
import type { DocPageKind } from "@/types/doc"

/**
 * A page's icon, in Phosphor's duotone weight; without one, a plain page, or a
 * folder drawn open or closed.
 */
export function DocIcon({
  icon,
  kind = "PAGE",
  isOpen = false,
  className,
}: {
  icon: string | null | undefined
  kind?: DocPageKind
  isOpen?: boolean
  className?: string
}) {
  const Icon =
    docIconOf(icon)?.icon ??
    (kind === "FOLDER" ? (isOpen ? FolderOpen : Folder) : File)

  return (
    <Icon
      aria-hidden
      weight={docIconOf(icon) ? "duotone" : "regular"}
      className={cn("shrink-0", className)}
    />
  )
}

/** Picks a page's icon from the Phosphor set, with a search. */
export function DocIconPicker({
  icon,
  kind,
  disabled,
  onChange,
  className,
}: {
  icon: string | null
  kind: DocPageKind
  disabled?: boolean
  onChange: (icon: string) => void
  className?: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState("")
  const results = searchDocIcons(query)

  const choose = (next: string) => {
    onChange(next)
    setIsOpen(false)
    setQuery("")
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={icon ? "Change icon" : "Add an icon"}
          className={cn(
            "grid size-14 place-items-center rounded-md text-moss transition-colors duration-(--dur-state) outline-none hover:bg-tray focus-visible:shadow-(--focus-ring) disabled:hover:bg-transparent",
            className
          )}
        >
          <DocIcon icon={icon} kind={kind} className="size-10" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 grid w-[340px] animate-fade-in gap-2 rounded-md border border-line bg-surface p-2 elevation-2"
        >
          <label className="flex h-9 items-center gap-2 rounded-sm bg-tray px-2.5 text-ink-2 focus-within:shadow-(--focus-ring)">
            <MagnifyingGlass aria-hidden className="size-4" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search icons"
              aria-label="Search icons"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
            />
          </label>
          <div
            role="listbox"
            aria-label="Icons"
            className="grid max-h-64 grid-cols-8 gap-0.5 overflow-y-auto"
          >
            {results.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={entry.id === icon}
                title={entry.label}
                onClick={() => choose(entry.id)}
                className="grid aspect-square place-items-center rounded-sm text-ink-2 outline-none hover:bg-tray hover:text-moss focus-visible:shadow-(--focus-ring) aria-selected:bg-moss-soft aria-selected:text-moss"
              >
                <entry.icon weight="duotone" className="size-5" aria-hidden />
                <span className="sr-only">{entry.label}</span>
              </button>
            ))}
          </div>
          {results.length === 0 ? (
            <p className="px-1 pb-1 text-caption text-muted">
              No icon matches.
            </p>
          ) : null}
          {icon ? (
            <button
              type="button"
              onClick={() => choose("")}
              className="flex h-8 items-center gap-2 rounded-sm px-2 text-label text-ink-2 outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"
            >
              <X aria-hidden className="size-3.5" />
              Remove icon
            </button>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
