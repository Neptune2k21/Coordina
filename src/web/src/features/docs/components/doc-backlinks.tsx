import { useEffect, useState } from "react"

import { listDocBacklinks, type DocsScope } from "@/features/docs/api/docs-api"
import { DocIcon } from "@/features/docs/components/doc-icon"
import { titleOf } from "@/features/docs/model/doc-tree"
import type { DocBacklink, DocPageSummary } from "@/types/doc"

/** The pages that mention this one, under its document; nothing when there are none. */
export function DocBacklinks({
  scope,
  pageId,
  onOpen,
}: {
  scope: DocsScope
  pageId: string
  onOpen: (page: DocPageSummary) => void
}) {
  const [backlinks, setBacklinks] = useState<DocBacklink[]>([])

  useEffect(() => {
    let isCurrent = true
    listDocBacklinks(scope, "PAGE", pageId)
      .then((found) => {
        if (isCurrent) setBacklinks(found)
      })
      // The page reads as well without them.
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [pageId, scope])

  if (backlinks.length === 0) return null

  return (
    <section
      aria-labelledby="doc-backlinks"
      className="mt-6 grid gap-2 border-t border-line pt-5 pb-10"
    >
      <h2 id="doc-backlinks" className="text-label text-ink-2">
        Mentioned in
      </h2>
      <ul className="grid gap-1">
        {backlinks.map(({ page, excerpts, decisions }) => {
          const excerpt = excerpts.at(0) ?? decisions.at(0)?.text
          return (
            <li key={page.id}>
              <button
                type="button"
                onClick={() => onOpen(page)}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 rounded-sm px-2 py-1.5 text-left outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"
              >
                <DocIcon
                  icon={page.icon}
                  className="mt-0.5 size-[18px] text-muted"
                />
                <span className="truncate text-[15px] font-semibold">
                  {titleOf(page)}
                </span>
                {excerpt ? (
                  <span className="col-start-2 truncate text-caption text-muted">
                    {excerpt}
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
