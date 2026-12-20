import { docBlocks } from "@/features/docs/editor/doc-schema"
import type { DocBlock } from "@/features/docs/editor/extension"

/** The blocks whose name, id or words contain every word typed after `/`. */
export function matchBlocks(query: string, blocks: DocBlock[] = docBlocks) {
  const words = query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean)
  if (words.length === 0) return blocks

  return blocks
    .filter((block) => {
      const text = `${block.id} ${block.label} ${block.keywords}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort(
      (a, b) =>
        Number(!a.label.toLowerCase().startsWith(words[0])) -
        Number(!b.label.toLowerCase().startsWith(words[0]))
    )
}
