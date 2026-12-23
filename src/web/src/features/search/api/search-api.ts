import { apiRequest } from "@/lib/api"
import type { NameHit } from "@/types/search"

/**
 * The workspace's projects, milestones, pages and cards with a matching name,
 * the closest first; without a query, the pages opened last.
 */
export function findByName(
  accessToken: string,
  workspaceId: string,
  query: string,
  projectId: string | null
) {
  const params = new URLSearchParams({ query })
  if (projectId) params.set("projectId", projectId)

  return apiRequest<NameHit[]>(
    `/workspaces/${workspaceId}/search/names?${params}`,
    { accessToken, errorMessage: "The search did not work. Try again." }
  )
}
