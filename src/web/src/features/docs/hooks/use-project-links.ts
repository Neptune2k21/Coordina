import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { useAuth } from "@/features/auth"
import { getBoardMilestones, getDefaultBoard } from "@/features/board"
import type { DocsScope } from "@/features/docs/api/docs-api"
import {
  buildLinks,
  noLinks,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import { listWorkspaceMembers } from "@/features/workspaces"
import { ApiError } from "@/lib/api"
import type { DocPageSummary } from "@/types/doc"
import type { Board, BoardMilestone } from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

type Loaded = {
  board: Board | null
  members: WorkspaceMember[]
  milestones: BoardMilestone[]
}

/** Coming back to the page right after leaving it does not ask again. */
const freshForMs = 5_000

async function load(scope: DocsScope): Promise<Loaded> {
  const { accessToken, workspaceId, projectId } = scope
  const [board, members] = await Promise.all([
    getDefaultBoard(accessToken, workspaceId, projectId).catch(
      (error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    ),
    listWorkspaceMembers(accessToken, workspaceId),
  ])
  // Without forecasts, milestones still show their date.
  const milestones = board
    ? await getBoardMilestones(
        accessToken,
        workspaceId,
        projectId,
        board.id
      ).catch(() => [])
    : []
  return { board, members, milestones }
}

/**
 * The project's people, cards, milestones and pages, for what a page mentions.
 * Read when the documents open, then again whenever the user comes back to
 * the window or asks through `refresh`, so mentions show the work as it is.
 */
export function useProjectLinks(
  scope: DocsScope | null,
  pages: DocPageSummary[]
): { links: ProjectLinks; refresh: () => void } {
  const { session } = useAuth()
  const currentUserId = session?.user.id ?? null
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const latest = useRef({ request: 0, at: 0 })

  const refresh = useCallback(() => {
    if (!scope || Date.now() - latest.current.at < freshForMs) return
    const request = latest.current.request + 1
    latest.current = { request, at: Date.now() }
    load(scope)
      .then((result) => {
        if (latest.current.request === request) setLoaded(result)
      })
      // What was read before stays shown; the next return tries again.
      .catch(() => {
        latest.current.at = 0
      })
  }, [scope])

  useEffect(() => {
    latest.current.at = 0
    refresh()
    const onVisible = () => document.visibilityState === "visible" && refresh()
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [refresh])

  const links = useMemo(
    () => (loaded ? buildLinks({ ...loaded, pages, currentUserId }) : noLinks),
    [currentUserId, loaded, pages]
  )

  return { links, refresh }
}
