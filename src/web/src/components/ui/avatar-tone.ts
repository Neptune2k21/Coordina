type AvatarTone = "moss" | "prob" | "warn" | "neutral"

const personTones: AvatarTone[] = ["moss", "prob", "warn"]

export function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** A stable tone per person, so the same teammate always reads the same color. */
export function toneFor(id: string): AvatarTone {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0)
  return personTones[sum % personTones.length]
}

export type { AvatarTone }
