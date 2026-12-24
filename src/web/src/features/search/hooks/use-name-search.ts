import { useCallback } from "react"

import { useAuth } from "@/features/auth"
import { findByName } from "@/features/search/api/search-api"
import { useWorkspaces } from "@/features/workspaces"
import { useTypedSearch } from "@/lib/use-typed-search"

/** What a name leads to in the workspace, as it is typed. */
export function useNameSearch(query: string, projectId: string | null) {
  const { session } = useAuth()
  const { activeWorkspaceId } = useWorkspaces()
  const accessToken = session?.accessToken
  const find = useCallback(
    (name: string) =>
      findByName(accessToken ?? "", activeWorkspaceId ?? "", name, projectId),
    [accessToken, activeWorkspaceId, projectId]
  )

  return useTypedSearch(query, accessToken && activeWorkspaceId ? find : null)
}
