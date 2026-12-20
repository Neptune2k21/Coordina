import type { DocPageSummary } from "@/types/doc"

export type DocNode = {
  page: DocPageSummary
  children: DocNode[]
}

export const untitled = "Untitled"

export function titleOf(page: Pick<DocPageSummary, "title" | "kind">) {
  return page.title.trim() || (page.kind === "FOLDER" ? "New folder" : untitled)
}

/** Nests the pages the API lists in tree order, each under its parent. */
export function buildDocTree(pages: DocPageSummary[]): DocNode[] {
  const nodes = new Map(
    pages.map((page): [string, DocNode] => [page.id, { page, children: [] }])
  )
  const roots: DocNode[] = []

  for (const page of [...pages].sort((a, b) => a.position - b.position)) {
    const node = nodes.get(page.id)!
    const parent = page.parentId ? nodes.get(page.parentId) : undefined
    ;(parent ? parent.children : roots).push(node)
  }

  return roots
}

/** The pages above a page, the top one first. */
export function ancestorsOf(pages: DocPageSummary[], pageId: string) {
  const byId = new Map(pages.map((page) => [page.id, page]))
  const ancestors: DocPageSummary[] = []

  for (
    let parentId = byId.get(pageId)?.parentId;
    parentId;
    parentId = byId.get(parentId)?.parentId
  ) {
    const parent = byId.get(parentId)
    if (!parent) break
    ancestors.unshift(parent)
  }

  return ancestors
}

export function isWithin(
  pages: DocPageSummary[],
  pageId: string,
  ancestorId: string
) {
  return (
    pageId === ancestorId ||
    ancestorsOf(pages, pageId).some((page) => page.id === ancestorId)
  )
}

/** Where a dragged page lands relative to the page it is dropped on. */
export type DropZone = "before" | "after" | "inside"

export type DocPlacement = { parentId: string | null; position: number }

/**
 * The parent and position a dragged page takes when dropped on a target, or
 * null when it cannot go there (on itself or inside its own subpages).
 * Positions count the siblings the user sees, without the dragged page, as
 * the API expects.
 */
export function placementFor(
  pages: DocPageSummary[],
  draggedId: string,
  targetId: string,
  zone: DropZone
): DocPlacement | null {
  const target = pages.find((page) => page.id === targetId)

  if (!target || isWithin(pages, targetId, draggedId)) {
    return null
  }

  const siblingsOf = (parentId: string | null) =>
    pages
      .filter((page) => page.parentId === parentId && page.id !== draggedId)
      .sort((a, b) => a.position - b.position)

  if (zone === "inside") {
    return { parentId: target.id, position: siblingsOf(target.id).length }
  }

  const index = siblingsOf(target.parentId).findIndex(
    (page) => page.id === target.id
  )

  return {
    parentId: target.parentId,
    position: zone === "before" ? index : index + 1,
  }
}
