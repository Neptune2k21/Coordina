/** Starting lists for a new project. They only name the lists: no card is ever created for the user. */
export const listPresets = [
  { id: "simple", label: "Simple", lists: ["To do", "Doing", "Done"] },
  {
    id: "design",
    label: "Design",
    lists: ["Ideas", "Sketching", "In review", "Approved"],
  },
  {
    id: "engineering",
    label: "Engineering",
    lists: ["To do", "In progress", "In review", "Done"],
  },
  {
    id: "support",
    label: "Support",
    lists: ["New", "Investigating", "Waiting on customer", "Solved"],
  },
] as const

export type ListPresetId = (typeof listPresets)[number]["id"]

export const maxStartingLists = 12

export function presetLists(id: ListPresetId) {
  const lists: readonly string[] =
    listPresets.find((preset) => preset.id === id)?.lists ?? []
  return [...lists]
}

/** Trimmed, non-empty, distinct titles, in order. */
export function cleanListTitles(titles: readonly string[]) {
  const seen = new Set<string>()

  return titles
    .map((title) => title.trim())
    .filter((title) => {
      const key = title.toLowerCase()
      if (!title || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, maxStartingLists)
}
