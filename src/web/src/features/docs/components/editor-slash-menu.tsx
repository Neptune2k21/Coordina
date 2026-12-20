import type { EditorView } from "prosemirror-view"
import type { EditorState } from "prosemirror-state"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { matchBlocks } from "@/features/docs/editor/block-search"
import type { DocBlock } from "@/features/docs/editor/extension"
import {
  slashKey,
  slashQuery,
  type SlashKeys,
} from "@/features/docs/editor/slash-menu"
import { useViewportTick } from "@/features/docs/hooks/use-editor-overlay"
import { cn } from "@/lib/utils"

/** The block menu that opens on `/`: type to filter, arrows and Enter to pick. */
export function SlashMenu({
  view,
  state,
  keysRef,
}: {
  view: EditorView
  state: EditorState
  keysRef: SlashKeys
}) {
  const query = slashQuery(state)
  const blocks = useMemo(() => matchBlocks(query?.query ?? ""), [query?.query])
  const [chosen, setChosen] = useState({ for: "", index: 0 })
  const list = useRef<HTMLDivElement>(null)
  const queryKey = query ? `${query.from}:${query.query}` : ""
  const index =
    chosen.for === queryKey
      ? Math.min(chosen.index, Math.max(blocks.length - 1, 0))
      : 0
  useViewportTick(query !== null)

  const pick = (block: DocBlock) => {
    if (!query) return
    view.dispatch(view.state.tr.delete(query.from, query.to))
    block.apply(view)
  }

  useEffect(() => {
    keysRef.current = (event) => {
      if (event.key === "Escape") {
        view.dispatch(view.state.tr.setMeta(slashKey, "dismiss"))
        return true
      }
      if (blocks.length === 0) return false
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1
        setChosen({
          for: queryKey,
          index: (index + step + blocks.length) % blocks.length,
        })
        return true
      }
      if (event.key === "Enter" || event.key === "Tab") {
        pick(blocks[index])
        return true
      }
      return false
    }
    return () => {
      keysRef.current = null
    }
  })

  // A query that matches nothing once a word is done is just text: let it be.
  const isDeadEnd =
    query !== null && blocks.length === 0 && query.query.endsWith(" ")
  useEffect(() => {
    if (isDeadEnd) view.dispatch(view.state.tr.setMeta(slashKey, "dismiss"))
  }, [isDeadEnd, view])

  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [index])

  if (!query) return null

  const at = view.coordsAtPos(query.from)
  const opensUp = at.bottom + 340 > window.innerHeight

  return createPortal(
    <div
      role="listbox"
      aria-label="Insert a block"
      ref={list}
      onMouseDown={(event) => event.preventDefault()}
      style={{ left: at.left, top: opensUp ? at.top - 8 : at.bottom + 8 }}
      className={cn(
        "fixed z-50 grid max-h-80 w-72 animate-menu-in gap-px overflow-y-auto rounded-md border border-line bg-surface p-1.5 elevation-2",
        opensUp && "-translate-y-full"
      )}
    >
      <p className="px-2 pt-1 pb-1.5 text-caption font-semibold text-muted">
        {blocks.length > 0 ? "Blocks" : "No block matches"}
      </p>
      {blocks.map((block, position) => (
        <button
          key={block.id}
          type="button"
          role="option"
          data-index={position}
          aria-selected={position === index}
          onMouseEnter={() => setChosen({ for: queryKey, index: position })}
          onClick={() => pick(block)}
          className="flex items-center gap-3 rounded-sm px-2 py-1.5 text-left outline-none aria-selected:bg-tray"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-ink-2">
            <block.icon aria-hidden weight="duotone" className="size-[18px]" />
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-[14px] font-semibold">
              {block.label}
            </span>
            <span className="truncate text-caption text-muted">
              {block.description}
            </span>
          </span>
          {block.shortcut ? (
            <span className="font-mono text-data-sm text-muted">
              {block.shortcut.trim()}
            </span>
          ) : null}
        </button>
      ))}
    </div>,
    document.body
  )
}
