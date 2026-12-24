import { clearDate } from "@/lib/dates"
import { holdsWords } from "@/lib/text-match"
import type { NameHit, NameHitKind } from "@/types/search"

/** A screen of the app that can be jumped to by its name. */
export type Screen = {
  name: string
  path: string
  /** The keys that go there directly. */
  keys?: string
}

export const screens: Screen[] = [
  { name: "My work", path: "/app", keys: "g w" },
  { name: "Projects", path: "/app/projects", keys: "g p" },
  { name: "Settings", path: "/app/settings", keys: "g s" },
  { name: "Profile", path: "/app/profile" },
]

export type Jump = {
  id: string
  name: string
  path: string
  hit: NameHit | null
  keys?: string
}

export type JumpSection = { title: string; jumps: Jump[] }

const titles: Record<NameHitKind, string> = {
  PROJECT: "Projects",
  MILESTONE: "Milestones",
  PAGE: "Pages",
  CARD: "Cards",
}

/** Where a hit opens: a milestone still ahead opens on its forecast. */
export function pathOf(hit: NameHit) {
  const project = `/app/projects/${hit.project.id}`
  switch (hit.kind) {
    case "PROJECT":
      return project
    case "PAGE":
      return `${project}/docs/${hit.id}`
    case "MILESTONE":
      return hit.card?.isCompleted
        ? `${project}?card=${hit.id}`
        : `${project}?forecast=${hit.id}`
    case "CARD":
      return `${project}?card=${hit.id}`
  }
}

/** Where a hit is, from its project down. */
export function trailOf(hit: NameHit) {
  if (hit.kind === "PROJECT") return ["Projects", hit.name]
  const above = hit.kind === "PAGE" ? hit.path : [hit.card?.listTitle ?? ""]
  return [hit.project.name, ...above, nameOf(hit)].filter(Boolean)
}

export function nameOf(hit: NameHit) {
  return hit.name || "Untitled"
}

/** What tells two hits of the same name apart, beside their project. */
export function factOf(hit: NameHit) {
  if (hit.card?.milestoneDate) return clearDate(hit.card.milestoneDate)
  return hit.kind === "PAGE" ? (hit.path.at(-1) ?? "") : hit.card?.listTitle
}

/** How far along a card is, for its tile. */
export function fillOfHit({ card }: NameHit) {
  if (card?.isCompleted) return 1
  return card && card.taskStatus !== "TODO" ? 0.5 : 0
}

function textSearch(projectId: string, query: string): Jump {
  const params = new URLSearchParams({ q: query })
  return {
    id: "text-search",
    name: `Search pages for “${query}”`,
    path: `/app/projects/${projectId}/docs?${params}`,
    hit: null,
  }
}

/**
 * Hits by kind, the kind of the closest one first, then the app's screens.
 * `answered` is the query the hits answer; with nothing typed they are the
 * pages opened last. In a project, what was typed can also be looked for in
 * the text of its pages.
 */
export function jumpSections(
  hits: NameHit[],
  answered: string | null,
  query: string,
  projectId: string | null
): JumpSection[] {
  const sections = new Map<string, Jump[]>()
  for (const hit of hits) {
    const title = answered ? titles[hit.kind] : "Opened last"
    const jumps = sections.get(title) ?? []
    jumps.push({ id: hit.id, name: nameOf(hit), path: pathOf(hit), hit })
    sections.set(title, jumps)
  }

  const places = screens
    .filter((screen) => holdsWords(screen.name, query))
    .map((screen) => ({ id: screen.path, hit: null, ...screen }))

  return [
    ...[...sections].map(([title, jumps]) => ({ title, jumps })),
    ...(places.length > 0 ? [{ title: "Go to", jumps: places }] : []),
    ...(projectId && query
      ? [{ title: "In the pages", jumps: [textSearch(projectId, query)] }]
      : []),
  ]
}
