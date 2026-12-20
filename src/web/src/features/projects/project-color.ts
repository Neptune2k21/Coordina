const projectColors = [
  "slate",
  "teal",
  "sky",
  "indigo",
  "rose",
  "amber",
  "emerald",
  "violet",
] as const

/** A color for a new project, stable for a given name, so the sidebar tells projects apart. */
export function autoProjectColor(name: string) {
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0)
  return projectColors[sum % projectColors.length]
}
