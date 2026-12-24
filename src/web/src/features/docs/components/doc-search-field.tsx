import { MagnifyingGlass, X } from "@phosphor-icons/react"
import { useRef } from "react"

import type { DocSearch } from "@/features/docs/hooks/use-doc-search"
import { cn } from "@/lib/utils"

/** The longest search the API takes. */
const maxQueryLength = 100

type DocSearchFieldProps = {
  query: string
  onQuery: (query: string) => void
  cursor: DocSearch["cursor"]
  /** The results it moves in, and the one pointed at. */
  resultsId: string
  pointedId: string | undefined
}

/** Searches the text of the project's pages; the results take the page's place. */
export function DocSearchField({
  query,
  onQuery,
  cursor,
  resultsId,
  pointedId,
}: DocSearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const change = (next: string) => {
    onQuery(next)
    cursor.restart()
  }

  return (
    <label className="flex h-9 shrink-0 items-center gap-2 rounded-sm border border-line bg-surface pr-1 pl-2.5 text-muted focus-within:shadow-(--focus-ring)">
      <MagnifyingGlass
        aria-hidden
        className={cn(
          "size-4 shrink-0 transition-colors duration-(--dur-state)",
          query && "text-moss"
        )}
      />
      <input
        ref={input}
        role="combobox"
        aria-label="Search pages"
        aria-expanded={query !== ""}
        aria-controls={resultsId}
        aria-activedescendant={pointedId}
        autoComplete="off"
        spellCheck={false}
        maxLength={maxQueryLength}
        placeholder="Search pages"
        value={query}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (query === "") return
          if (event.key === "Escape") return change("")
          cursor.onKeyDown(event)
        }}
        className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear the search"
          onClick={() => {
            change("")
            input.current?.focus()
          }}
          className="grid size-7 shrink-0 animate-pop place-items-center rounded-[6px] outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      ) : null}
    </label>
  )
}
