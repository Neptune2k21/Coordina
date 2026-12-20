import {
  Copy,
  DotsThree,
  PencilSimple,
  Plus,
  ShareNetwork,
  Star,
  Trash,
} from "@phosphor-icons/react"
import { useState } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DocIcon } from "@/features/docs/components/doc-icon"
import {
  titleOf,
  type DocNode,
  type DropZone,
} from "@/features/docs/model/doc-tree"
import { cn } from "@/lib/utils"
import type { DocPageSummary } from "@/types/doc"

export type DocTreeActions = {
  selectedId: string | null
  favouriteIds: string[]
  expanded: ReadonlySet<string>
  onToggle: (pageId: string) => void
  onOpen: (page: DocPageSummary) => void
  onAddChild: (parent: DocPageSummary) => void
  onRename: (page: DocPageSummary, title: string) => void
  onDuplicate: (page: DocPageSummary) => void
  onFavourite: (page: DocPageSummary, isFavourite: boolean) => void
  onShare: (page: DocPageSummary) => void
  onTrash: (page: DocPageSummary) => void
  onDrop: (draggedId: string, target: DocPageSummary, zone: DropZone) => void
}

const dragType = "application/x-coordina-doc"

/** Where on a row the pointer is: its top and bottom quarters place around it. */
function zoneAt(event: React.DragEvent<HTMLElement>): DropZone {
  const box = event.currentTarget.getBoundingClientRect()
  const ratio = (event.clientY - box.top) / box.height
  return ratio < 0.25 ? "before" : ratio > 0.75 ? "after" : "inside"
}

/** One page or folder of the sidebar's tree, with its subpages when open. */
export function DocTreeItem({
  node,
  depth,
  actions,
}: {
  node: DocNode
  depth: number
  actions: DocTreeActions
}) {
  const { page, children } = node
  const [zone, setZone] = useState<DropZone | null>(null)
  const [isRenaming, setIsRenaming] = useState(false)
  const isOpen = actions.expanded.has(page.id)
  const canEdit = page.permission !== "VIEW"
  const isFavourite = actions.favouriteIds.includes(page.id)
  const hasChildren = children.length > 0 || page.kind === "FOLDER"

  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-selected={actions.selectedId === page.id}
    >
      <div
        draggable={canEdit && !isRenaming}
        onDragStart={(event) => {
          event.dataTransfer.setData(dragType, page.id)
          event.dataTransfer.effectAllowed = "move"
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes(dragType)) return
          event.preventDefault()
          setZone(zoneAt(event))
        }}
        onDragLeave={() => setZone(null)}
        onDrop={(event) => {
          event.preventDefault()
          setZone(null)
          const draggedId = event.dataTransfer.getData(dragType)
          if (draggedId && draggedId !== page.id)
            actions.onDrop(draggedId, page, zoneAt(event))
        }}
        style={{ paddingLeft: 8 + depth * 16 }}
        className={cn(
          "group/row relative flex min-h-8 items-center gap-1 rounded-sm pr-1 text-[14px] text-ink-2 transition-colors duration-(--dur-state) hover:bg-tray",
          actions.selectedId === page.id &&
            "bg-surface font-semibold text-ink elevation-1 hover:bg-surface",
          zone === "inside" &&
            "bg-moss-soft shadow-[inset_0_0_0_1.5px_var(--moss)]"
        )}
      >
        {zone === "before" || zone === "after" ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute right-1 left-1 h-0.5 rounded-full bg-moss",
              zone === "before" ? "-top-px" : "-bottom-px"
            )}
          />
        ) : null}
        {isRenaming ? (
          <RenameField
            page={page}
            onDone={(title) => {
              setIsRenaming(false)
              if (title !== null && title !== page.title)
                actions.onRename(page, title)
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              // Like a file tree: a folder opens and closes; a page opens, and
              // shows its subpages, which a second click hides again.
              if (page.kind === "FOLDER") return actions.onToggle(page.id)
              const isSelected = actions.selectedId === page.id
              if (children.length > 0 && (!isOpen || isSelected)) {
                actions.onToggle(page.id)
              }
              if (!isSelected) actions.onOpen(page)
            }}
            onDoubleClick={() =>
              page.kind === "FOLDER" && canEdit && setIsRenaming(true)
            }
            className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left outline-none focus-visible:rounded-[6px] focus-visible:shadow-(--focus-ring)"
          >
            <DocIcon
              icon={page.icon}
              kind={page.kind}
              isOpen={isOpen}
              className={cn(
                "size-[17px]",
                page.icon ? "text-moss" : "text-muted"
              )}
            />
            <span className="min-w-0 flex-1 truncate">{titleOf(page)}</span>
          </button>
        )}
        <span className="flex items-center opacity-0 transition-opacity duration-(--dur-state) group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-[[aria-expanded=true]]:opacity-100">
          <RowMenu
            page={page}
            canEdit={canEdit}
            isFavourite={isFavourite}
            actions={actions}
            onRename={() => setIsRenaming(true)}
          />
          {canEdit ? (
            <button
              type="button"
              aria-label={`Add a page inside ${titleOf(page)}`}
              title="Add a page inside"
              onClick={() => actions.onAddChild(page)}
              className="grid size-6 place-items-center rounded-[6px] text-muted outline-none hover:bg-surface hover:text-ink focus-visible:shadow-(--focus-ring)"
            >
              <Plus aria-hidden className="size-3.5" />
            </button>
          ) : null}
        </span>
      </div>
      {isOpen && children.length > 0 ? (
        <ul role="group">
          {children.map((child) => (
            <DocTreeItem
              key={child.page.id}
              node={child}
              depth={depth + 1}
              actions={actions}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function RowMenu({
  page,
  canEdit,
  isFavourite,
  actions,
  onRename,
}: {
  page: DocPageSummary
  canEdit: boolean
  isFavourite: boolean
  actions: DocTreeActions
  onRename: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${titleOf(page)}`}
          className="grid size-6 place-items-center rounded-[6px] text-muted outline-none hover:bg-surface hover:text-ink focus-visible:shadow-(--focus-ring) aria-expanded:bg-surface aria-expanded:text-ink"
        >
          <DotsThree aria-hidden weight="bold" className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        {page.kind === "FOLDER" && canEdit ? (
          <DropdownMenuItem onSelect={onRename}>
            <PencilSimple /> Rename
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          onSelect={() => actions.onFavourite(page, !isFavourite)}
        >
          <Star weight={isFavourite ? "fill" : "regular"} />
          {isFavourite ? "Remove from favourites" : "Add to favourites"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onDuplicate(page)}>
          <Copy /> Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onShare(page)}>
          <ShareNetwork /> Share
        </DropdownMenuItem>
        {canEdit ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              tone="danger"
              onSelect={() => actions.onTrash(page)}
            >
              <Trash /> Move to trash
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RenameField({
  page,
  onDone,
}: {
  page: DocPageSummary
  onDone: (title: string | null) => void
}) {
  return (
    <input
      autoFocus
      defaultValue={page.title}
      aria-label="Folder name"
      maxLength={200}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) =>
        onDone(
          event.currentTarget.dataset.cancelled
            ? null
            : event.currentTarget.value.trim()
        )
      }
      onKeyDown={(event) => {
        if (event.key === "Escape")
          event.currentTarget.dataset.cancelled = "true"
        if (event.key === "Enter" || event.key === "Escape")
          event.currentTarget.blur()
      }}
      className="min-w-0 flex-1 rounded-[6px] bg-surface px-1.5 py-0.5 text-[14px] text-ink shadow-(--focus-ring) outline-none"
    />
  )
}
