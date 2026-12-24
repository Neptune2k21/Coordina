import { holdsWords } from "@/lib/text-match"
import type { DocExcerptPart } from "@/types/doc"

/** What a search showed of a page before it was opened. */
export type DocPassage = { query: string; excerpt: DocExcerptPart[] }

function sharedLength(a: string, b: string) {
  let length = 0
  while (length < a.length && length < b.length && a[length] === b[length])
    length++
  return length
}

const reversed = (text: string) => [...text].reverse().join("")

/**
 * Which of a page's blocks the passage comes from: the one that shares the
 * most text around the first word found. When the passage marks nothing, it is
 * the first block that says what was typed, if any.
 */
export function blockOfPassage(
  blocks: string[],
  { excerpt, query }: DocPassage
) {
  const at = excerpt.findIndex((part) => part.isMatch)
  if (at < 0) return blocks.findIndex((text) => holdsWords(text, query))

  const textOf = (parts: DocExcerptPart[]) =>
    parts.map((part) => part.text).join("")
  const word = excerpt[at].text
  const before = reversed(textOf(excerpt.slice(0, at)))
  const after = textOf(excerpt.slice(at + 1))
  let best = { index: -1, shared: -1 }

  blocks.forEach((text, index) => {
    for (
      let from = text.indexOf(word);
      from >= 0;
      from = text.indexOf(word, from + 1)
    ) {
      const shared =
        sharedLength(reversed(text.slice(0, from)), before) +
        sharedLength(text.slice(from + word.length), after)
      if (shared > best.shared) best = { index, shared }
    }
  })
  return best.index
}
