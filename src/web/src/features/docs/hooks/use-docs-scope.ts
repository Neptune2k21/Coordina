import { useMemo } from "react"

import type { DocsScope } from "@/features/docs/api/docs-api"
import { useAuth } from "@/features/auth"
import { useWorkspaces } from "@/features/workspaces"

/** The signed-in user's way into a project's documents, or null while signing in. */
export function useDocsScope(projectId: string): DocsScope | null {
  const { session } = useAuth()
  const { activeWorkspaceId } = useWorkspaces()
  const accessToken = session?.accessToken

  return useMemo(
    () =>
      accessToken && activeWorkspaceId
        ? { accessToken, workspaceId: activeWorkspaceId, projectId }
        : null,
    [accessToken, activeWorkspaceId, projectId]
  )
}
