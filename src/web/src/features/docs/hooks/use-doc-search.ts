import { useCallback } from "react"

import { searchDocs, type DocsScope } from "@/features/docs/api/docs-api"
import { useResultCursor } from "@/lib/use-result-cursor"
import { useTypedSearch } from "@/lib/use-typed-search"
import type { DocSearchHit } from "@/types/doc"

/** The pages that say what is typed, and the one the keyboard points at. */
export function useDocSearch(
  scope: DocsScope | null,
  query: string,
  onOpen: (hit: DocSearchHit) => void
) {
  const find = useCallback(
    (words: string) => (scope ? searchDocs(scope, words) : Promise.resolve([])),
    [scope]
  )
  const search = useTypedSearch(query, scope && query ? find : null)
  const cursor = useResultCursor({
    query,
    count: search.hits.length,
    isSettled: search.isSettled,
    onChoose: (index) => onOpen(search.hits[index]),
  })

  return { ...search, cursor }
}

export type DocSearch = ReturnType<typeof useDocSearch>
