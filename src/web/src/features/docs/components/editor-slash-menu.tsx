import { CaretRight } from "@phosphor-icons/react"
import type { EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Glider } from "@/components/ui/glider"
import { ProjectShelf } from "@/features/docs/components/project-shelf"
import {
  isProjectBlock,
  menuEntries,
  projectBlocks,
  type DocMenuEntry,
} from "@/features/docs/editor/block-groups"
import { matchBlocks } from "@/features/docs/editor/block-search"
import type { DocBlock } from "@/features/docs/editor/extension"
import { slashQuery } from "@/features/docs/editor/menu-queries"
import type { MenuKeys } from "@/features/docs/editor/typed-query"
import { useViewportTick } from "@/features/docs/hooks/use-editor-overlay"
import type { ProjectLinks } from "@/features/docs/model/project-links"
import { cn } from "@/lib/utils"

type Cursor = { for: string; index: number; sub: number | null }

/**
 * The block menu that opens on `/`. Without a query it opens on the project's
 * own blocks, then the others with related ones grouped (headings, lists,
 * tables and columns…), each group opening on hover or →; typing searches
 * every block directly.
 */
export function SlashMenu({
  view,
  state,
  links,
  keysRef,
}: {
  view: EditorView
  state: EditorState
  links: ProjectLinks
  keysRef: MenuKeys
}) {
  const query = slashQuery.of(state)
  const text = query?.query.trim() ?? ""
  const entries = useMemo<DocMenuEntry[]>(
    () =>
      text
        ? matchBlocks(text).map((block) => ({ kind: "block", block }))
        : [
            ...projectBlocks.map((block): DocMenuEntry => ({
              kind: "block",
              block,
            })),
            ...menuEntries((block) => !isProjectBlock(block)),
          ],
    [text]
  )
  // Without a query the first entries stand side by side, on the shelf.
  const shelf = text ? 0 : projectBlocks.length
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
        slashQuery.dismiss(view)
        return true
      }
      if (entries.length === 0) return false
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1
        if (index < shelf || (index === shelf && step < 0 && sub === null)) {
          move({
            index: index === shelf ? 0 : step > 0 ? shelf : entries.length - 1,
            sub: null,
          })
        } else if (group && sub !== null) {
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
      if (
        index < shelf &&
        (event.key === "ArrowRight" || event.key === "ArrowLeft")
      ) {
        const step = event.key === "ArrowRight" ? 1 : -1
        move({ index: (index + step + shelf) % shelf })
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
    if (isDeadEnd) slashQuery.dismiss(view)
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
        className="relative grid max-h-[380px] w-80 origin-top-left animate-menu-in grid-cols-[minmax(0,1fr)] gap-px overflow-y-auto rounded-md border border-line bg-surface p-1.5 elevation-2"
      >
        <Glider at={index < shelf ? "shelf" : `${queryKey}:${index}`} />
        {shelf > 0 ? (
          <ProjectShelf
            blocks={projectBlocks}
            links={links}
            selected={index}
            onPoint={(position) => move({ index: position, sub: null })}
            onPick={pick}
          />
        ) : null}
        {entries.length === 0 ? (
          <p className="px-2 py-1.5 text-caption text-muted">
            No block by that name
          </p>
        ) : null}
        {entries.map((item, position) => {
          if (position < shelf) return null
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
              className="relative flex items-center gap-3 rounded-sm px-2 py-1.5 text-left outline-none active:scale-[0.985] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
            >
              <BlockIcon
                icon={shown.icon}
                isProject={item.kind === "block" && isProjectBlock(item.block)}
              />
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
          className="relative grid w-64 animate-menu-in gap-px rounded-md border border-line bg-surface p-1.5 elevation-2"
          style={{ marginTop: subTop }}
        >
          <Glider at={`${group.id}:${sub}`} />
          {group.blocks.map((block, position) => (
            <button
              key={block.id}
              type="button"
              role="option"
              aria-selected={position === sub}
              onMouseEnter={() => move({ sub: position })}
              onClick={() => pick(block)}
              className="relative flex items-center gap-3 rounded-sm px-2 py-1.5 text-left outline-none active:scale-[0.985] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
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

function BlockIcon({
  icon: Icon,
  isProject = false,
}: {
  icon: DocBlock["icon"]
  isProject?: boolean
}) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-ink-2",
        isProject && "border-transparent bg-moss-soft text-moss"
      )}
    >
      <Icon aria-hidden weight="duotone" className="size-[18px]" />
    </span>
  )
}
