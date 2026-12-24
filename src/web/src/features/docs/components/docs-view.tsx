import { useCallback, useEffect, useId, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { listDocTemplates } from "@/features/docs/api/docs-api"
import { DocPageView } from "@/features/docs/components/doc-page-view"
import { DocSearchField } from "@/features/docs/components/doc-search-field"
import { DocSearchResults } from "@/features/docs/components/doc-search-results"
import { DocSharingDialog } from "@/features/docs/components/doc-sharing-dialog"
import { DocTrashDialog } from "@/features/docs/components/doc-trash-dialog"
import { DocsHome } from "@/features/docs/components/docs-home"
import {
  DocsSidebar,
  type NewPageChoice,
} from "@/features/docs/components/docs-sidebar"
import { useDocQuery } from "@/features/docs/hooks/use-doc-query"
import { useDocSearch } from "@/features/docs/hooks/use-doc-search"
import { useDocsScope } from "@/features/docs/hooks/use-docs-scope"
import { useDocsTree } from "@/features/docs/hooks/use-docs-tree"
import { useProjectLinks } from "@/features/docs/hooks/use-project-links"
import type { DocPassage } from "@/features/docs/model/doc-passage"
import { isWithin, placementFor } from "@/features/docs/model/doc-tree"
import type { DocPageSummary, DocSearchHit, DocTemplate } from "@/types/doc"

type DocsViewProps = {
  projectId: string
  /** The open page, or none for the documents' home. */
  pageId: string | undefined
  /** A completed project's documents can be read, not changed. */
  isReadOnly: boolean
  onOpenPage: (pageId: string | null) => void
  onOpenCard: (cardId: string) => void
}

const noPages: DocPageSummary[] = []

/** A project's documents: the tree beside the open page, or beside what a search finds. */
export function DocsView({
  projectId,
  pageId,
  isReadOnly,
  onOpenPage,
  onOpenCard,
}: DocsViewProps) {
  const scope = useDocsScope(projectId)
  const docs = useDocsTree(scope)
  const [templates, setTemplates] = useState<DocTemplate[]>([])
  const [sharing, setSharing] = useState<DocPageSummary | null>(null)
  const [isTrashOpen, setIsTrashOpen] = useState(false)
  const accessToken = scope?.accessToken

  const { query: typed, setQuery, forget } = useDocQuery()
  const query = typed.trim()
  const [found, setFound] = useState<{
    pageId: string
    passage: DocPassage
  } | null>(null)
  const openPage = (id: string | null, passage?: DocPassage) => {
    setFound(id && passage ? { pageId: id, passage } : null)
    forget()
    onOpenPage(id)
  }
  const openHit = (hit: DocSearchHit) =>
    openPage(hit.page.id, { query, excerpt: hit.excerpt })
  const search = useDocSearch(scope, query, openHit)
  const resultsId = useId()
  const optionId = (index: number) => `${resultsId}-${index}`

  useEffect(() => {
    if (!accessToken) return
    void listDocTemplates(accessToken)
      .then(setTemplates)
      .catch(() => undefined)
  }, [accessToken])

  const pages = docs.tree?.pages ?? noPages
  const { links, refresh } = useProjectLinks(scope, pages)
  const favouriteIds = docs.tree?.favouriteIds ?? []
  const { create } = docs

  const createPage = useCallback(
    async (choice: NewPageChoice, parentId: string | null = null) => {
      const page = await create({
        parentId,
        ...(choice.kind === "PAGE" && choice.template
          ? { template: choice.template }
          : {}),
        kind: choice.kind,
      })
      if (page?.page.kind === "PAGE") onOpenPage(page.page.id)
    },
    [create, onOpenPage]
  )

  const open = (page: DocPageSummary) =>
    page.kind === "PAGE" && openPage(page.id)

  if (docs.error) {
    return (
      <p className="py-16 text-center text-body text-ink-2">{docs.error}</p>
    )
  }

  if (!scope || !docs.tree) {
    return <DocsSkeleton />
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="flex max-h-[calc(100svh-7.5rem)] min-h-0 flex-col overflow-y-auto rounded-lg border border-line bg-surface-2/70 p-2.5 lg:sticky lg:top-0">
        <DocsSidebar
          isSearching={query !== ""}
          search={
            <DocSearchField
              query={typed}
              onQuery={setQuery}
              cursor={search.cursor}
              resultsId={resultsId}
              pointedId={
                search.hits.length > 0
                  ? optionId(search.cursor.index)
                  : undefined
              }
            />
          }
          pages={pages}
          favouriteIds={favouriteIds}
          recentIds={docs.tree.recentIds}
          templates={templates}
          canCreate={!isReadOnly}
          onCreate={(choice) => void createPage(choice)}
          onOpenTrash={() => setIsTrashOpen(true)}
          actions={{
            selectedId: pageId ?? null,
            onOpen: open,
            onAddChild: (parent) =>
              void createPage({ kind: "PAGE" }, parent.id),
            onRename: (page, title) => void docs.rename(page.id, title),
            onDuplicate: (page) => void docs.duplicate(page.id),
            onFavourite: (page, isFavourite) =>
              void docs.setFavourite(page.id, isFavourite),
            onShare: setSharing,
            onTrash: (page) =>
              void docs.trash(page).then((done) => {
                if (done && pageId && isWithin(pages, pageId, page.id))
                  onOpenPage(null)
              }),
            onDrop: (draggedId, target, zone) => {
              const placement = placementFor(pages, draggedId, target.id, zone)
              if (placement) void docs.move(draggedId, placement)
            },
          }}
        />
      </aside>

      <main className="min-h-[calc(100svh-7.5rem)] min-w-0 rounded-xl bg-surface px-5 py-4 elevation-1 sm:px-8 lg:px-12">
        {query ? (
          <DocSearchResults
            id={resultsId}
            query={query}
            search={search}
            optionId={optionId}
            onOpen={openHit}
          />
        ) : pageId ? (
          <DocPageView
            key={pageId}
            scope={scope}
            pageId={pageId}
            pages={pages}
            links={links}
            passage={found?.pageId === pageId ? found.passage : undefined}
            onRefreshLinks={refresh}
            isFavourite={favouriteIds.includes(pageId)}
            onOpen={open}
            onOpenCard={onOpenCard}
            onFavourite={(page, isFavourite) =>
              void docs.setFavourite(page.id, isFavourite)
            }
            onShare={setSharing}
            onDetailsSaved={docs.patch}
          />
        ) : (
          <DocsHome
            recent={docs.tree.recentIds
              .map((id) => pages.find((page) => page.id === id))
              .filter((page): page is DocPageSummary => page !== undefined)}
            templates={templates}
            canCreate={!isReadOnly}
            onOpen={open}
            onCreate={(choice) => void createPage(choice)}
          />
        )}
      </main>

      {sharing ? (
        <DocSharingDialog
          scope={scope}
          page={sharing}
          onClose={() => setSharing(null)}
          onSaved={() => void docs.reload()}
        />
      ) : null}
      {isTrashOpen ? (
        <DocTrashDialog
          scope={scope}
          onClose={() => setIsTrashOpen(false)}
          onChanged={() => void docs.reload()}
        />
      ) : null}
    </div>
  )
}

function DocsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[256px_minmax(0,1fr)]">
      <Skeleton className="h-[420px] rounded-lg" />
      <Skeleton className="h-[560px] rounded-xl" />
    </div>
  )
}
