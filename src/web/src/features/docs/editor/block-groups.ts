import {
  Image,
  ListBullets,
  Table,
  TextHTwo,
  type Icon,
} from "@phosphor-icons/react"

import { docBlocks } from "@/features/docs/editor/doc-schema"
import type { DocBlock } from "@/features/docs/editor/extension"

/** Blocks of one kind, offered together in a sub-menu. */
export type DocBlockGroup = {
  id: string
  label: string
  description: string
  icon: Icon
  blocks: DocBlock[]
}

/** One line of a block menu: a block, or a group that opens on its blocks. */
export type DocMenuEntry =
  { kind: "block"; block: DocBlock } | { kind: "group"; group: DocBlockGroup }

const groups: Array<Omit<DocBlockGroup, "blocks"> & { members: string[] }> = [
  {
    id: "headings",
    label: "Heading",
    description: "Big, medium or small.",
    icon: TextHTwo,
    members: ["heading-1", "heading-2", "heading-3"],
  },
  {
    id: "lists",
    label: "List",
    description: "Bullets, numbers or to-dos.",
    icon: ListBullets,
    members: ["bullet-list", "ordered-list", "task-list"],
  },
  {
    id: "layout",
    label: "Table & columns",
    description: "A table, or blocks side by side.",
    icon: Table,
    members: ["table", "columns-2", "columns-3"],
  },
  {
    id: "media",
    label: "Image & file",
    description: "A picture or any file.",
    icon: Image,
    members: ["image", "file"],
  },
]

/**
 * The blocks as menus show them: related blocks gathered in groups, each
 * group where its first block would be. A group left with one block shows
 * that block alone; `include` drops the blocks a menu does not offer.
 */
export function menuEntries(
  include: (block: DocBlock) => boolean = () => true,
  blocks: DocBlock[] = docBlocks
): DocMenuEntry[] {
  const offered = blocks.filter(include)
  const entries: DocMenuEntry[] = []
  const placed = new Set<string>()

  for (const block of offered) {
    if (placed.has(block.id)) continue
    const group = groups.find((candidate) =>
      candidate.members.includes(block.id)
    )
    const members = group
      ? group.members
          .map((id) => offered.find((entry) => entry.id === id))
          .filter((entry): entry is DocBlock => entry !== undefined)
      : [block]
    members.forEach((member) => placed.add(member.id))
    if (group && members.length > 1) {
      entries.push({
        kind: "group",
        group: {
          id: group.id,
          label: group.label,
          description: group.description,
          icon: group.icon,
          blocks: members,
        },
      })
    } else {
      entries.push({ kind: "block", block })
    }
  }

  return entries
}

/** Blocks a block can turn into: not the ones that only stand on their own. */
export function canTurnInto(block: DocBlock) {
  return !["divider", "table", "image", "file"].includes(block.id)
}
