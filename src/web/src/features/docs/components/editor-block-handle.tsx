import {
  Columns,
  Copy,
  DotsSixVertical,
  MarkdownLogo,
  Plus,
  Trash,
} from "@phosphor-icons/react"
import type { EditorView } from "prosemirror-view"
import { useEffect, useState, type RefObject } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  deleteBlock,
  duplicateBlock,
  focusBlock,
  insertParagraphAfter,
  startBlockDrag,
  topBlockAt,
} from "@/features/docs/editor/block-commands"
import { canTurnInto, menuEntries } from "@/features/docs/editor/block-groups"
import type { DocBlock } from "@/features/docs/editor/extension"
import { unwrapColumns } from "@/features/docs/editor/extensions/columns"
import { copyAsMarkdown } from "@/features/docs/editor/markdown-clipboard"

type Hovered = { position: number; top: number; height: number }

/**
 * The handle beside the block under the pointer: `+` adds a block below and
 * opens the block menu; the grip drags the block, or opens its menu on click.
 */
export function BlockHandle({
  view,
  frame,
}: {
  view: EditorView
  frame: RefObject<HTMLDivElement | null>
}) {
  const [hovered, setHovered] = useState<Hovered | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  useEffect(() => {
    const root = frame.current
    if (!root) return

    const onMove = (event: MouseEvent) => {
      if (isMenuOpen) return
      const box = view.dom.getBoundingClientRect()
      if (event.clientY < box.top || event.clientY > box.bottom)
        return setHovered(null)
      const found = view.posAtCoords({
        left: box.left + 24,
        top: event.clientY,
      })
      const block = found
        ? topBlockAt(view.state, found.inside >= 0 ? found.inside : found.pos)
        : null
      const dom = block ? view.nodeDOM(block.position) : null
      if (!block || !(dom instanceof HTMLElement)) return setHovered(null)
      const rect = dom.getBoundingClientRect()
      const frameTop = root.getBoundingClientRect().top
      setHovered({
        position: block.position,
        top: rect.top - frameTop,
        height: Math.min(rect.height, 30),
      })
    }
    const onLeave = () => !isMenuOpen && setHovered(null)

    root.addEventListener("mousemove", onMove)
    root.addEventListener("mouseleave", onLeave)
    return () => {
      root.removeEventListener("mousemove", onMove)
      root.removeEventListener("mouseleave", onLeave)
    }
  }, [frame, isMenuOpen, view])

  if (!hovered) return null

  const { position } = hovered

  return (
    <div
      className="absolute left-2 flex items-center gap-0.5 text-muted"
      style={{ top: hovered.top + hovered.height / 2 - 14 }}
    >
      <button
        type="button"
        aria-label="Add a block below"
        title="Add a block below"
        onClick={() => {
          insertParagraphAfter(view, position)
          view.dispatch(view.state.tr.insertText("/"))
        }}
        className="grid size-7 place-items-center rounded-[6px] outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
      >
        <Plus className="size-4" />
      </button>
      <button
        type="button"
        draggable
        aria-label="Drag to move, or click for block actions"
        title="Drag to move · Click for actions"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        // The menu opens on click, not on press: pressing starts a drag.
        onClick={() => setIsMenuOpen(true)}
        onDragStart={(event) =>
          startBlockDrag(view, position, event.nativeEvent)
        }
        className="grid h-7 w-5 cursor-grab place-items-center rounded-[6px] outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) active:cursor-grabbing aria-expanded:bg-tray"
      >
        <DotsSixVertical weight="bold" className="size-4" />
      </button>
      <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DropdownMenuTrigger asChild>
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 right-0 h-7 w-5"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            view.focus()
          }}
          align="start"
          side="left"
          className="max-h-[min(70svh,520px)] w-60 overflow-y-auto"
        >
          <DropdownMenuLabel>Turn into</DropdownMenuLabel>
          {menuEntries(canTurnInto).map((entry) =>
            entry.kind === "block" ? (
              <TurnInto
                key={entry.block.id}
                block={entry.block}
                view={view}
                position={position}
              />
            ) : (
              <DropdownMenuSub key={entry.group.id}>
                <DropdownMenuSubTrigger>
                  <entry.group.icon weight="duotone" />
                  {entry.group.label}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {entry.group.blocks.map((block) => (
                    <TurnInto
                      key={block.id}
                      block={block}
                      view={view}
                      position={position}
                    />
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )
          )}
          <DropdownMenuSeparator />
          {view.state.doc.nodeAt(position)?.type.name === "columnList" ? (
            <DropdownMenuItem onSelect={() => unwrapColumns(view, position)}>
              <Columns /> Unwrap columns
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => duplicateBlock(view, position)}>
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => copyAsMarkdown(view, position)}>
            <MarkdownLogo /> Copy as Markdown
          </DropdownMenuItem>
          <DropdownMenuItem
            tone="danger"
            onSelect={() => deleteBlock(view, position)}
          >
            <Trash /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function TurnInto({
  block,
  view,
  position,
}: {
  block: DocBlock
  view: EditorView
  position: number
}) {
  return (
    <DropdownMenuItem
      onSelect={() => {
        focusBlock(view, position)
        block.apply(view)
      }}
    >
      <block.icon weight="duotone" />
      {block.label}
    </DropdownMenuItem>
  )
}
