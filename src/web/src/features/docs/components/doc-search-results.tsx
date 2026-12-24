import { CaretRight, WarningCircle } from "@phosphor-icons/react"
import { Fragment, useEffect, useRef } from "react"

import { EmptyState } from "@/components/ui/empty-state"
import { Glider } from "@/components/ui/glider"
import { MatchedName } from "@/components/ui/matched-name"
import { Skeleton } from "@/components/ui/skeleton"
import { DocIcon } from "@/features/docs/components/doc-icon"
import type { DocSearch } from "@/features/docs/hooks/use-doc-search"
import { titleOf } from "@/features/docs/model/doc-tree"
import { holdsWords } from "@/lib/text-match"
import type { DocExcerptPart, DocSearchHit } from "@/types/doc"

/** The most pages the API answers with. */
const mostHits = 20

type DocSearchResultsProps = {
  id: string
  query: string
  search: DocSearch
  optionId: (index: number) => string
  onOpen: (hit: DocSearchHit) => void
}

/** The pages that say what was typed, each with the passage that does. */
export function DocSearchResults({
  id,
  query,
  search,
  optionId,
  onOpen,
}: DocSearchResultsProps) {
  const list = useRef<HTMLDivElement>(null)
  const { hits, answered, error, isSettled } = search
  const { index, point } = search.cursor
  // With no passage to show, only a title a typo away was found.
  const isGuess =
    hits.length > 0 &&
    hits.every(
      (hit) =>
        hit.excerpt.length === 0 && !holdsWords(hit.page.title, answered ?? "")
    )

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest" })
  }, [index, answered])

  return (
    <section
      aria-label="Search results"
      className="mx-auto grid w-full max-w-[760px] gap-4 py-6"
    >
      <header className="grid gap-1 px-3">
        <h2 className="font-display text-title-1 wrap-anywhere">“{query}”</h2>
        <p role="status" className="min-h-5 text-label text-ink-2">
          {answered === null || error
            ? null
            : summaryOf(hits.length, isGuess, answered)}
        </p>
      </header>

      {error ? (
        <p className="flex items-center gap-3 px-3 text-body text-ink-2">
          <WarningCircle aria-hidden className="size-5 shrink-0 text-danger" />
          {error}
        </p>
      ) : null}
      {answered === null ? <Waiting /> : null}
      {isSettled && !error && hits.length === 0 ? (
        <EmptyState
          title="No page says that"
          body="Every word typed has to be in the page. Try fewer words, or another way to say it."
        />
      ) : null}

      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label="Pages found"
        aria-busy={!isSettled}
        className="relative grid gap-0.5"
      >
        <Glider at={`${answered}:${index}:${hits.length}`} />
        {hits.map((hit, position) => (
          <button
            key={hit.page.id}
            id={optionId(position)}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={position === index}
            onMouseMove={() => position !== index && point(position)}
            onClick={() => onOpen(hit)}
            className="group relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-sm px-3 py-3 text-left outline-none active:scale-[0.99] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
          >
            <DocIcon
              icon={hit.page.icon}
              className="mt-0.5 size-5 text-muted transition-[color,scale] duration-(--dur-state) ease-spring group-aria-selected:scale-110 group-aria-selected:text-moss"
            />
            <span className="flex min-w-0 items-baseline gap-3">
              <span className="min-w-0 truncate text-[16px] font-semibold text-ink">
                <MatchedName name={titleOf(hit.page)} query={answered ?? ""} />
              </span>
              <Path titles={hit.path} />
            </span>
            {hit.excerpt.length > 0 ? (
              <span className="col-start-2 line-clamp-3 text-[14px] leading-[1.55] wrap-anywhere text-ink-2 sm:line-clamp-2">
                {startsMidSentence(hit.excerpt) ? "… " : null}
                {hit.excerpt.map((part, at) =>
                  part.isMatch ? (
                    <mark
                      key={at}
                      className="rounded-[4px] bg-moss-soft px-0.5 font-semibold text-ink"
                    >
                      {part.text}
                    </mark>
                  ) : (
                    <Fragment key={at}>{part.text}</Fragment>
                  )
                )}
                {stopsMidSentence(hit.excerpt) ? " …" : null}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  )
}

const startsMidSentence = (excerpt: DocExcerptPart[]) =>
  /^\s*\p{Ll}/u.test(excerpt[0].text)

const stopsMidSentence = (excerpt: DocExcerptPart[]) =>
  !/[.!?…]\s*$/u.test(excerpt.at(-1)?.text ?? "")

function summaryOf(count: number, isGuess: boolean, answered: string) {
  if (count === 0) return null
  if (isGuess) return `Nothing says “${answered}”. These titles are close.`
  if (count >= mostHits) return `The ${mostHits} closest pages`
  return count === 1 ? "1 page" : `${count} pages`
}

/** Where the page is, so two of the same name are never confused. */
function Path({ titles }: { titles: string[] }) {
  if (titles.length === 0) return null
  return (
    <span className="flex max-w-[45%] min-w-0 shrink-0 items-center gap-1 text-caption text-muted">
      {titles.map((title, position) => (
        <Fragment key={position}>
          {position > 0 ? (
            <CaretRight aria-hidden className="size-3 shrink-0" />
          ) : null}
          <span className="truncate">{title || "Untitled"}</span>
        </Fragment>
      ))}
    </span>
  )
}

function Waiting() {
  return (
    <div className="grid gap-5 px-3 py-2">
      {[0, 1, 2].map((line) => (
        <div key={line} className="grid gap-2">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </div>
  )
}
