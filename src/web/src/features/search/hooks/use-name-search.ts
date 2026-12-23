import { useEffect, useState } from "react"

import { useAuth } from "@/features/auth"
import { findByName } from "@/features/search/api/search-api"
import { useWorkspaces } from "@/features/workspaces"
import { ApiError } from "@/lib/api"
import type { NameHit } from "@/types/search"

/** Long enough to skip the letters typed in one go, too short to be felt. */
const typingPauseMs = 90

type Answer = { to: string; hits: NameHit[]; error: string | null }

/**
 * What a name leads to, as it is typed. The last answer stays until the next
 * one comes, so the list does not blink; `isSettled` says whether it answers
 * what is typed now.
 */
export function useNameSearch(query: string, projectId: string | null) {
  const { session } = useAuth()
  const { activeWorkspaceId } = useWorkspaces()
  const accessToken = session?.accessToken
  const [answer, setAnswer] = useState<Answer | null>(null)

  useEffect(() => {
    if (!accessToken || !activeWorkspaceId) return undefined

    let isCurrent = true
    const settle = (hits: NameHit[], error: string | null = null) => {
      if (isCurrent) setAnswer({ to: query, hits, error })
    }
    const timer = setTimeout(
      () => {
        findByName(accessToken, activeWorkspaceId, query, projectId)
          .then((hits) => settle(hits))
          .catch((error: unknown) =>
            settle(
              [],
              error instanceof ApiError
                ? error.message
                : "The search did not work. Try again."
            )
          )
      },
      query ? typingPauseMs : 0
    )

    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [accessToken, activeWorkspaceId, projectId, query])

  return {
    hits: answer?.hits ?? [],
    answered: answer?.to ?? null,
    error: answer?.error ?? null,
    isSettled: answer?.to === query,
  }
}
