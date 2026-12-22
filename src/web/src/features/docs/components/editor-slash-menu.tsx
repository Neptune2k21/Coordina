import { CaretRight } from "@phosphor-icons/react"
import type { EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import {
  menuEntries,
  type DocMenuEntry,
} from "@/features/docs/editor/block-groups"
import { matchBlocks } from "@/features/docs/editor/block-search"
import type { DocBlock } from "@/features/docs/editor/extension"
import {
  slashKey,
  slashQuery,
  type SlashKeys,
} from "@/features/docs/editor/slash-menu"
import { useViewportTick } from "@/features/docs/hooks/use-editor-overlay"
import { cn } from "@/lib/utils"

type Cursor = { for: string; index: number; sub: number | null }

/**
 * The block menu that opens on `/`. Without a query it shows the blocks with
 * related ones grouped (headings, lists, tables and columns…), each group
 * opening on hover or →; typing searches every block directly.
 */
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
  const text = query?.query.trim() ?? ""
  const entries = useMemo<DocMenuEntry[]>(
    () =>
      text
        ? matchBlocks(text).map((block) => ({ kind: "block", block }))
        : menuEntries(),
    [text]
  )
  const queryKey = query ? `${query.from}:${query.query}` : ""
  const [cursor, setCursor] = useState<Cursor>({ for: "", index: 0, sub: null })
  const current =
    cursor.for === queryKey ? cursor : { for: queryKey, index: 0, sub: null }
  const index = Math.min(current.index, Math.max(entries.length - 1, 0))
  const entry = entries[index] as DocMenuEntry | undefined
  const group = entry?.kind === "group" ? entry.group : null
  const sub =
    group && current.sub !== null
      ? Math.min(current.sub, group.blocks.length - 1)
      : null
  const list = useRef<HTMLDivElement>(null)
  const [subTop, setSubTop] = useState(0)
  useViewportTick(query !== null)

  const move = (next: Partial<Omit<Cursor, "for">>) =>
    setCursor({ for: queryKey, index, sub, ...next })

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
      if (entries.length === 0) return false
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1
        if (group && sub !== null) {
          move({
            sub: (sub + step + group.blocks.length) % group.blocks.length,
          })
        } else {
          move({
            index: (index + step + entries.length) % entries.length,
            sub: null,
          })
        }
        return true
      }
      if (event.key === "ArrowRight" && group) {
        move({ sub: 0 })
        return true
      }
      if (event.key === "ArrowLeft" && sub !== null) {
        move({ sub: null })
        return true
      }
      if (event.key === "Enter" || event.key === "Tab") {
        if (entry?.kind === "block") pick(entry.block)
        else if (group && sub !== null) pick(group.blocks[sub])
        else move({ sub: 0 })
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
    query !== null && entries.length === 0 && query.query.endsWith(" ")
  useEffect(() => {
    if (isDeadEnd) view.dispatch(view.state.tr.setMeta(slashKey, "dismiss"))
  }, [isDeadEnd, view])

  // The group's blocks open beside the group's own line, wherever the list scrolled.
  const isGroupOpen = group !== null && sub !== null
  useLayoutEffect(() => {
    const menu = list.current
    const item = menu?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    if (!isGroupOpen || !menu || !item) return
    setSubTop(
      item.getBoundingClientRect().top - menu.getBoundingClientRect().top - 6
    )
  }, [index, isGroupOpen])

  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [index])

  if (!query) return null

  const at = view.coordsAtPos(query.from)
  const opensUp = at.bottom + 360 > window.innerHeight
  const opensLeft = at.left + 288 + 272 > window.innerWidth

  return createPortal(
    <div
      onMouseDown={(event) => event.preventDefault()}
      style={{ left: at.left, top: opensUp ? at.top - 8 : at.bottom + 8 }}
      className={cn(
        "fixed z-50 flex items-start gap-1.5",
        opensUp && "-translate-y-full",
        opensLeft && "flex-row-reverse"
      )}
    >
      <div
        role="listbox"
        aria-label="Insert a block"
        ref={list}
        className="grid max-h-80 w-72 animate-menu-in gap-px overflow-y-auto rounded-md border border-line bg-surface p-1.5 elevation-2"
      >
        <p className="px-2 pt-1 pb-1.5 text-caption font-semibold text-muted">
          {entries.length > 0
            ? text
              ? "Blocks"
              : "Insert"
            : "No block matches"}
        </p>
        {entries.map((item, position) => {
          const shown = item.kind === "block" ? item.block : item.group
          return (
            <button
              key={shown.id}
              type="button"
              role="option"
              data-index={position}
              aria-selected={position === index}
              aria-haspopup={item.kind === "group" ? "listbox" : undefined}
              aria-expanded={
                item.kind === "group"
                  ? position === index && sub !== null
                  : undefined
              }
              onMouseEnter={() =>
                move({ index: position, sub: item.kind === "group" ? 0 : null })
              }
              onClick={() =>
                item.kind === "block"
                  ? pick(item.block)
                  : move({ index: position, sub: 0 })
              }
              className="flex items-center gap-3 rounded-sm px-2 py-1.5 text-left outline-none aria-selected:bg-tray"
            >
              <BlockIcon icon={shown.icon} />
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[14px] font-semibold">
                  {shown.label}
                </span>
                <span className="truncate text-caption text-muted">
                  {shown.description}
                </span>
              </span>
              {item.kind === "group" ? (
                <CaretRight aria-hidden className="size-3.5 text-muted" />
              ) : item.block.shortcut ? (
                <span className="font-mono text-data-sm text-muted">
                  {item.block.shortcut.trim()}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      {group && sub !== null ? (
        <div
          role="listbox"
          aria-label={group.label}
          className="grid w-64 animate-menu-in gap-px rounded-md border border-line bg-surface p-1.5 elevation-2"
          style={{ marginTop: subTop }}
        >
          {group.blocks.map((block, position) => (
            <button
              key={block.id}
              type="button"
              role="option"
              aria-selected={position === sub}
              onMouseEnter={() => move({ sub: position })}
              onClick={() => pick(block)}
              className="flex items-center gap-3 rounded-sm px-2 py-1.5 text-left outline-none aria-selected:bg-tray"
            >
              <BlockIcon icon={block.icon} />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                {block.label}
              </span>
              {block.shortcut ? (
                <span className="font-mono text-data-sm text-muted">
                  {block.shortcut.trim()}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    document.body
  )
}

function BlockIcon({ icon: Icon }: { icon: DocBlock["icon"] }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-ink-2">
      <Icon aria-hidden weight="duotone" className="size-[18px]" />
    </span>
  )
}
