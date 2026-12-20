import { useEffect, useState } from "react"

import { useAuth } from "@/features/auth"
import { listProjects } from "@/features/projects/project-api"
import { useWorkspaces } from "@/features/workspaces"
import type { Project } from "@/types/project"

/**
 * Active projects for the sidebar. Reloads when `refreshKey` changes (the
 * shell passes the path), so projects created or archived elsewhere appear
 * on the next navigation.
 */
export function useSidebarProjects(refreshKey: string) {
  const { session } = useAuth()
  const { activeWorkspaceId } = useWorkspaces()
  const [projects, setProjects] = useState<Project[]>([])
  const accessToken = session?.accessToken

  useEffect(() => {
    if (!accessToken || !activeWorkspaceId) {
      return undefined
    }

    let isCurrent = true
    listProjects(accessToken, activeWorkspaceId, {
      includeArchived: false,
      includeCompleted: false,
    })
      .then((items) => {
        if (isCurrent) {
          setProjects([...items].sort((a, b) => a.name.localeCompare(b.name)))
        }
      })
      .catch(() => undefined)

    return () => {
      isCurrent = false
    }
  }, [accessToken, activeWorkspaceId, refreshKey])

  return projects
}
