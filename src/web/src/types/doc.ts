import type { components } from "@/types/api-contract"

type Schemas = components["schemas"]

export type DocPageSummary = Schemas["DocPageSummaryResponse"]
export type DocPageKind = DocPageSummary["kind"]
export type DocPageWidth = DocPageSummary["width"]
export type DocPageAccess = DocPageSummary["access"]
export type DocPermission = DocPageSummary["permission"]
export type DocTree = Schemas["DocTreeResponse"]
export type DocTemplate = Schemas["DocTemplateResponse"]
export type DocTemplateCode = DocTemplate["template"]
export type DocContentSaved = Schemas["DocContentSavedResponse"]
export type DocSharing = Schemas["DocSharingResponse"]
export type DocGrant = Schemas["DocGrantResponse"]
export type DocBacklink = Schemas["DocBacklinkResponse"]
export type DocSearchHit = Schemas["DocSearchHitResponse"]
export type DocExcerptPart = Schemas["DocExcerptPartResponse"]
export type DocFile = Schemas["DocFileResponse"]

/** The editor's JSON: a ProseMirror document. */
export type DocContent = {
  type: string
  attrs?: Record<string, unknown>
  content?: DocContent[]
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>
  text?: string
}

export type DocPage = Omit<Schemas["DocPageResponse"], "content"> & {
  content: DocContent | null
}
