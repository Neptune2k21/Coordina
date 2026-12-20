import { useCallback, useEffect, useState } from "react"

import {
  createDocPage,
  duplicateDocPage,
  getDocTree,
  moveDocPage,
  restoreDocPage,
  setDocFavourite,
  trashDocPage,
  updateDocPage,
  type DocsScope,
  type NewDocPage,
} from "@/features/docs/api/docs-api"
import { titleOf, type DocPlacement } from "@/features/docs/model/doc-tree"
import { ApiError } from "@/lib/api"
import { toast } from "@/lib/toast"
import type { DocPageSummary, DocTree } from "@/types/doc"

function messageOf(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

/** A project's pages as the sidebar shows them, and the changes made from it. */
export function useDocsTree(scope: DocsScope | null) {
  const [tree, setTree] = useState<DocTree | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!scope) return
    try {
      setTree(await getDocTree(scope))
      setError(null)
    } catch (requestError) {
      setError(messageOf(requestError, "Documents could not be loaded."))
    }
  }, [scope])

  useEffect(() => {
    queueMicrotask(() => void reload())
  }, [reload])

  /** Runs a change, then reloads the tree; a failure shows as a toast. */
  const change = useCallback(
    async <T>(run: (scope: DocsScope) => Promise<T>, failure: string) => {
      if (!scope) return null
      try {
        const result = await run(scope)
        await reload()
        return result
      } catch (requestError) {
        toast({ message: messageOf(requestError, failure) })
        return null
      }
    },
    [reload, scope]
  )

  const create = useCallback(
    (page: NewDocPage) =>
      change(
        (docs) => createDocPage(docs, page),
        "The page could not be created."
      ),
    [change]
  )

  const move = useCallback(
    (pageId: string, placement: DocPlacement) =>
      change(
        (docs) =>
          moveDocPage(docs, pageId, placement.parentId, placement.position),
        "The page could not be moved."
      ),
    [change]
  )

  const rename = useCallback(
    (pageId: string, title: string) =>
      change(
        (docs) => updateDocPage(docs, pageId, { title }),
        "The page could not be renamed."
      ),
    [change]
  )

  const duplicate = useCallback(
    (pageId: string) =>
      change(
        (docs) => duplicateDocPage(docs, pageId),
        "The page could not be duplicated."
      ),
    [change]
  )

  const trash = useCallback(
    async (page: DocPageSummary) => {
      const done = await change(
        (docs) => trashDocPage(docs, page.id).then(() => true),
        "The page could not be moved to the trash."
      )
      if (done) {
        toast({
          message: `${titleOf(page)} moved to the trash`,
          undo: () =>
            change(
              (docs) => restoreDocPage(docs, page.id),
              "The page could not be restored."
            ),
        })
      }
      return done
    },
    [change]
  )

  const setFavourite = useCallback(
    (pageId: string, isFavourite: boolean) =>
      change(
        (docs) => setDocFavourite(docs, pageId, isFavourite).then(() => true),
        "Favourites could not be updated."
      ),
    [change]
  )

  /** Shows a page's new details at once, before the tree reloads. */
  const patch = useCallback((summary: DocPageSummary) => {
    setTree((current) =>
      current
        ? {
            ...current,
            pages: current.pages.map((page) =>
              page.id === summary.id ? summary : page
            ),
          }
        : current
    )
  }, [])

  return {
    tree,
    error,
    reload,
    create,
    move,
    rename,
    duplicate,
    trash,
    setFavourite,
    patch,
  }
}

export type DocsTreeState = ReturnType<typeof useDocsTree>
