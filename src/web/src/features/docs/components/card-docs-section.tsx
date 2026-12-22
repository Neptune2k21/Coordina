import { Gavel } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { listDocBacklinks } from "@/features/docs/api/docs-api"
import { DocIcon } from "@/features/docs/components/doc-icon"
import { useDocsScope } from "@/features/docs/hooks/use-docs-scope"
import { titleOf } from "@/features/docs/model/doc-tree"
import { personName } from "@/features/docs/model/project-links"
import { longDate } from "@/lib/dates"
import type { DocBacklink } from "@/types/doc"
import type { WorkspaceMember } from "@/types/workspace"

/** On a card: the decisions that affect it and the pages that mention it. */
export function CardDocsSection({
  projectId,
  cardId,
  members,
  onOpenPage,
}: {
  projectId: string
  cardId: string
  members: WorkspaceMember[]
  onOpenPage: (pageId: string) => void
}) {
  const scope = useDocsScope(projectId)
  const [backlinks, setBacklinks] = useState<DocBacklink[]>([])

  useEffect(() => {
    if (!scope) return
    let isCurrent = true
    listDocBacklinks(scope, "CARD", cardId)
      .then((found) => {
        if (isCurrent) setBacklinks(found)
      })
      // The card reads as well without them.
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [cardId, scope])

  if (backlinks.length === 0) return null

  const decisions = backlinks.flatMap(({ page, decisions: taken }) =>
    taken.map((decision) => ({ page, decision }))
  )
  const row =
    "grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 rounded-sm px-2 py-1.5 text-left outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)"

  return (
    <section aria-labelledby="card-docs" className="grid gap-2">
      <h3 id="card-docs" className="text-label text-ink-2">
        Docs
      </h3>
      <ul className="grid gap-0.5">
        {decisions.map(({ page, decision }, index) => {
          const author = members.find(
            (member) => member.userId === decision.decidedById
          )
          const facts = [
            decision.decidedOn ? longDate(decision.decidedOn) : null,
            author ? personName(author) : null,
            titleOf(page),
          ].filter(Boolean)
          return (
            <li key={`${page.id}-${index}`}>
              <button
                type="button"
                className={row}
                onClick={() => onOpenPage(page.id)}
              >
                <Gavel
                  aria-hidden
                  weight="duotone"
                  className="mt-0.5 size-[18px] text-moss"
                />
                <span className="line-clamp-3 text-body text-ink">
                  <span className="sr-only">Decision: </span>
                  {decision.text}
                </span>
                <span className="col-start-2 truncate text-caption text-muted">
                  {facts.join(" · ")}
                </span>
              </button>
            </li>
          )
        })}
        {backlinks
          .filter((backlink) => backlink.decisions.length === 0)
          .map(({ page, excerpts }) => (
            <li key={page.id}>
              <button
                type="button"
                className={row}
                onClick={() => onOpenPage(page.id)}
              >
                <DocIcon
                  icon={page.icon}
                  className="mt-0.5 size-[18px] text-muted"
                />
                <span className="truncate text-body text-ink">
                  {titleOf(page)}
                </span>
                {excerpts.length > 0 ? (
                  <span className="col-start-2 truncate text-caption text-muted">
                    {excerpts[0]}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
      </ul>
    </section>
  )
}
