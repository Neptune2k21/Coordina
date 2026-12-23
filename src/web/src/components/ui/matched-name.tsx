import { matchedPart } from "@/lib/text-match"

/** The name, with what was typed standing out. */
export function MatchedName({ name, query }: { name: string; query: string }) {
  const part = matchedPart(name, query)
  if (!part) return name
  const [from, to] = part
  return (
    <>
      {name.slice(0, from)}
      <span className="text-moss underline decoration-moss/40 decoration-2 underline-offset-3">
        {name.slice(from, to)}
      </span>
      {name.slice(to)}
    </>
  )
}
