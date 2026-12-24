import { ApiError, apiRequest } from "@/lib/api"
import type {
  DocBacklink,
  DocContent,
  DocFile,
  DocContentSaved,
  DocGrant,
  DocPage,
  DocPageAccess,
  DocPageKind,
  DocPageSummary,
  DocPageWidth,
  DocSearchHit,
  DocSharing,
  DocTemplate,
  DocTemplateCode,
  DocTree,
} from "@/types/doc"

/** Where a project's documents live in the API. */
export type DocsScope = {
  accessToken: string
  workspaceId: string
  projectId: string
}

const errorMessage = "Documents request failed."

function docsPath({ workspaceId, projectId }: DocsScope, path = "") {
  return `/workspaces/${workspaceId}/projects/${projectId}/docs${path}`
}

function send<T>(
  scope: DocsScope,
  path: string,
  method = "GET",
  body?: unknown
) {
  return apiRequest<T>(docsPath(scope, path), {
    accessToken: scope.accessToken,
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    errorMessage,
  })
}

export function getDocTree(scope: DocsScope) {
  return send<DocTree>(scope, "")
}

export function listDocTemplates(accessToken: string) {
  return apiRequest<DocTemplate[]>("/doc-templates", {
    accessToken,
    errorMessage,
  })
}

/** The pages whose title or text says what was typed, the closest first. */
export function searchDocs(scope: DocsScope, query: string) {
  return send<DocSearchHit[]>(
    scope,
    `/search?${new URLSearchParams({ query })}`
  )
}

export type NewDocPage = {
  kind?: DocPageKind
  parentId?: string | null
  title?: string
  icon?: string
  template?: DocTemplateCode
  access?: DocPageAccess
  position?: number
}

export function createDocPage(scope: DocsScope, page: NewDocPage) {
  return send<DocPage>(scope, "", "POST", page)
}

export function getDocPage(scope: DocsScope, pageId: string) {
  return send<DocPage>(scope, `/${pageId}`)
}

export type DocPageDetails = {
  title?: string
  icon?: string
  cover?: string
  width?: DocPageWidth
}

export function updateDocPage(
  scope: DocsScope,
  pageId: string,
  details: DocPageDetails
) {
  return send<DocPageSummary>(scope, `/${pageId}`, "PATCH", details)
}

export function saveDocContent(
  scope: DocsScope,
  pageId: string,
  content: DocContent,
  schemaVersion: number,
  baseRevision: number
) {
  return send<DocContentSaved>(scope, `/${pageId}/content`, "PUT", {
    content,
    schemaVersion,
    baseRevision,
  })
}

export function moveDocPage(
  scope: DocsScope,
  pageId: string,
  parentId: string | null,
  position: number
) {
  return send<DocPageSummary>(scope, `/${pageId}/move`, "POST", {
    parentId,
    position,
  })
}

export function duplicateDocPage(scope: DocsScope, pageId: string) {
  return send<DocPageSummary>(scope, `/${pageId}/duplicate`, "POST")
}

export function trashDocPage(scope: DocsScope, pageId: string) {
  return send<undefined>(scope, `/${pageId}`, "DELETE")
}

export function listDocTrash(scope: DocsScope) {
  return send<DocPageSummary[]>(scope, "/trash")
}

export function restoreDocPage(scope: DocsScope, pageId: string) {
  return send<DocPageSummary>(scope, `/${pageId}/restore`, "POST")
}

export function deleteDocPage(scope: DocsScope, pageId: string) {
  return send<undefined>(scope, `/${pageId}/permanent`, "DELETE")
}

export function setDocFavourite(
  scope: DocsScope,
  pageId: string,
  isFavourite: boolean
) {
  return send<undefined>(
    scope,
    `/${pageId}/favourite`,
    isFavourite ? "PUT" : "DELETE"
  )
}

export function recordDocVisit(scope: DocsScope, pageId: string) {
  return send<undefined>(scope, `/${pageId}/visit`, "POST")
}

/** The pages that mention a card (milestones included), a page or a person. */
export function listDocBacklinks(
  scope: DocsScope,
  kind: "CARD" | "PAGE" | "PERSON",
  targetId: string
) {
  return send<DocBacklink[]>(
    scope,
    `/backlinks?kind=${kind}&targetId=${targetId}`
  )
}

export function getDocSharing(scope: DocsScope, pageId: string) {
  return send<DocSharing>(scope, `/${pageId}/sharing`)
}

export function updateDocSharing(
  scope: DocsScope,
  pageId: string,
  access: DocPageAccess,
  people: DocGrant[]
) {
  return send<DocSharing>(scope, `/${pageId}/sharing`, "PUT", {
    access,
    people,
  })
}

/** Adds an image or a file to a page; a refusal says why, as the API put it. */
export async function uploadDocFile(
  scope: DocsScope,
  pageId: string,
  file: File
) {
  const form = new FormData()
  form.append("file", file)
  try {
    return await apiRequest<DocFile>(docsPath(scope, `/${pageId}/files`), {
      accessToken: scope.accessToken,
      method: "POST",
      body: form,
      errorMessage: "The file could not be added.",
    })
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    const reason =
      error.status === 413
        ? `${file.name} is too large.`
        : error.errors?.File?.[0]
    throw reason ? new ApiError(reason, error.status, error.errors) : error
  }
}

/** A page's image or file, as bytes: files are never served through a public link. */
export function getDocFile(scope: DocsScope, pageId: string, fileId: string) {
  return apiRequest<Blob>(docsPath(scope, `/${pageId}/files/${fileId}`), {
    accessToken: scope.accessToken,
    responseAs: "blob",
    errorMessage: "The file could not be loaded.",
  })
}
