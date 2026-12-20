import { useCallback, useEffect, useRef, useState } from "react"

import {
  getDocPage,
  recordDocVisit,
  saveDocContent,
  updateDocPage,
  type DocPageDetails,
  type DocsScope,
} from "@/features/docs/api/docs-api"
import { docSchemaVersion } from "@/features/docs/editor/doc-schema"
import { ApiError } from "@/lib/api"
import { useAutosave } from "@/lib/use-autosave"
import type { DocContent, DocPage, DocPageSummary } from "@/types/doc"

/** Why the page cannot be edited here, beyond the user's permission. */
export type DocPageLock = "conflict" | "outdated" | null

/**
 * One page: its document, saved a moment after each change from the revision
 * it was loaded at, and its title, icon and width.
 */
export function useDocPage(
  scope: DocsScope | null,
  pageId: string,
  onDetailsSaved: (summary: DocPageSummary) => void
) {
  const [page, setPage] = useState<DocPage | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Only what the user writes: the loaded document is the editor's starting
  // point, so opening a page saves nothing.
  const [content, setContent] = useState<DocContent | null>(null)
  const [lock, setLock] = useState<DocPageLock>(null)
  const [savedContent, setSavedContent] = useState<DocContent | null>(null)
  const revision = useRef(0)

  useEffect(() => {
    if (!scope) return
    let isCurrent = true

    getDocPage(scope, pageId)
      .then((loaded) => {
        if (!isCurrent) return
        revision.current = loaded.revision
        setPage(loaded)
        setLock(loaded.schemaVersion === docSchemaVersion ? null : "outdated")
        void recordDocVisit(scope, pageId).catch(() => undefined)
      })
      .catch((requestError: unknown) => {
        if (isCurrent) {
          setError(
            requestError instanceof ApiError && requestError.status === 404
              ? "This page does not exist, or it is not shared with you."
              : "The page could not be loaded."
          )
        }
      })

    return () => {
      isCurrent = false
    }
  }, [pageId, scope])

  const saveContent = useCallback(
    async (next: DocContent | null) => {
      if (!scope || !next) return
      try {
        const saved = await saveDocContent(
          scope,
          pageId,
          next,
          docSchemaVersion,
          revision.current
        )
        revision.current = saved.revision
        setSavedContent(next)
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 409) {
          setLock("conflict")
        }
        throw requestError
      }
    },
    [pageId, scope]
  )

  const autosave = useAutosave(content, saveContent, { delay: 700 })
  const hasUnsavedChanges =
    content !== null && content !== savedContent && lock === null

  // Leaving while a change waits to be saved asks first, and saves it meanwhile.
  const { flush } = autosave
  useEffect(() => {
    if (!hasUnsavedChanges) return
    const onLeave = (event: BeforeUnloadEvent) => {
      void flush()
      event.preventDefault()
    }
    window.addEventListener("beforeunload", onLeave)
    return () => window.removeEventListener("beforeunload", onLeave)
  }, [flush, hasUnsavedChanges])

  const updateDetails = useCallback(
    async (details: DocPageDetails) => {
      if (!scope) return
      setPage((current) =>
        current
          ? { ...current, page: { ...current.page, ...details } }
          : current
      )
      onDetailsSaved(await updateDocPage(scope, pageId, details))
    },
    [onDetailsSaved, pageId, scope]
  )

  return {
    page,
    error,
    content,
    setContent,
    lock,
    saveStatus: autosave.status,
    flush: autosave.flush,
    updateDetails,
  }
}
