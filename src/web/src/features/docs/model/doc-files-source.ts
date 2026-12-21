import type { DocsScope } from "@/features/docs/api/docs-api"

/** A page's address as text, for what is copied from it. */
export function docFilesSource(scope: DocsScope, pageId: string) {
  return [scope.workspaceId, scope.projectId, pageId].join("/")
}

/** Reads such an address back; pasted markup can say anything, so only ids pass. */
export function parseDocFilesSource(source: string) {
  const parts = source.split("/")
  const isAddress =
    parts.length === 3 &&
    parts.every((part) =>
      /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(part)
    )
  if (!isAddress) return null
  const [workspaceId, projectId, pageId] = parts
  return { workspaceId, projectId, pageId }
}
