import type { NameHit, NameHitKind } from "@/types/search"

/** A hit in the project "Web", for tests. */
export function hit(
  kind: NameHitKind,
  id: string,
  name: string,
  more: Partial<NameHit> = {}
): NameHit {
  return {
    kind,
    id,
    name,
    project: { id: "web", key: "WEB", name: "Web", icon: null, color: null },
    icon: null,
    path: [],
    card: null,
    ...more,
  }
}
