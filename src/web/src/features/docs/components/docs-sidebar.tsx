import {
  Clock,
  File,
  FolderSimplePlus,
  NotePencil,
  Plus,
  Star,
  Trash,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DocIcon } from "@/features/docs/components/doc-icon"
import {
  DocTreeItem,
  type DocTreeActions,
} from "@/features/docs/components/doc-tree-item"
import {
  ancestorsOf,
  buildDocTree,
  titleOf,
} from "@/features/docs/model/doc-tree"
import { cn } from "@/lib/utils"
import type { DocPageSummary, DocTemplate, DocTemplateCode } from "@/types/doc"

export type NewPageChoice =
  { kind: "PAGE"; template?: DocTemplateCode } | { kind: "FOLDER" }

type DocsSidebarProps = {
  /** The field that searches the pages. */
  search: React.ReactNode
  /** On a narrow screen the results come right under the field. */
  isSearching: boolean
  pages: DocPageSummary[]
  favouriteIds: string[]
  recentIds: string[]
  templates: DocTemplate[]
  canCreate: boolean
  onCreate: (choice: NewPageChoice) => void
  onOpenTrash: () => void
  actions: Omit<DocTreeActions, "expanded" | "onToggle" | "favouriteIds">
}

/** The project's documents: favourites, recent pages, the tree and the trash. */
export function DocsSidebar({
  search,
  isSearching,
  pages,
  favouriteIds,
  recentIds,
  templates,
  canCreate,
  onCreate,
  onOpenTrash,
  actions,
}: DocsSidebarProps) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const byId = new Map(pages.map((page) => [page.id, page]))
  const selectedId = actions.selectedId

  // The open page is always visible in the tree.
  useEffect(() => {
    if (!selectedId) return
    const above = ancestorsOf(pages, selectedId).map((page) => page.id)
    if (above.length === 0) return
    queueMicrotask(() =>
      setExpanded((current) =>
        above.every((id) => current.has(id))
          ? current
          : new Set([...current, ...above])
      )
    )
  }, [pages, selectedId])

  const onToggle = (pageId: string) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (!next.delete(pageId)) next.add(pageId)
      return next
    })

  const shortcuts = (ids: string[]) =>
    ids
      .map((id) => byId.get(id))
      .filter((page): page is DocPageSummary => page !== undefined)

  return (
    <nav aria-label="Documents" className="flex min-h-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="font-display text-title-3">Docs</h2>
        {canCreate ? (
          <NewPageMenu templates={templates} onCreate={onCreate} />
        ) : null}
      </div>
      {search}

      <div className={cn("contents", isSearching && "max-lg:hidden")}>
        <Shortcuts
          title="Favourites"
          icon={<Star weight="fill" />}
          pages={shortcuts(favouriteIds)}
          actions={actions}
        />
        <Shortcuts
          title="Recent"
          icon={<Clock />}
          pages={shortcuts(recentIds).slice(0, 5)}
          actions={actions}
        />

        <section
          aria-label="All pages"
          className="grid grid-cols-[minmax(0,1fr)] gap-1"
        >
          <h3 className="px-2 text-caption font-semibold text-muted">Pages</h3>
          {pages.length === 0 ? (
            <p className="px-2 text-caption text-muted">No pages yet.</p>
          ) : (
            <ul
              role="tree"
              aria-label="Pages"
              className="grid grid-cols-[minmax(0,1fr)] gap-px"
            >
              {buildDocTree(pages).map((node) => (
                <DocTreeItem
                  key={node.page.id}
                  node={node}
                  depth={0}
                  actions={{ ...actions, expanded, onToggle, favouriteIds }}
                />
              ))}
            </ul>
          )}
        </section>

        <button
          type="button"
          onClick={onOpenTrash}
          className="mt-auto flex min-h-8 items-center gap-2 rounded-sm px-2 text-[14px] text-ink-2 outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
        >
          <Trash aria-hidden className="size-[17px] text-muted" />
          Trash
        </button>
      </div>
    </nav>
  )
}

function Shortcuts({
  title,
  icon,
  pages,
  actions,
}: {
  title: string
  icon: React.ReactNode
  pages: DocPageSummary[]
  actions: Pick<DocTreeActions, "selectedId" | "onOpen">
}) {
  if (pages.length === 0) return null

  return (
    <section aria-label={title} className="grid gap-1">
      <h3 className="flex items-center gap-1.5 px-2 text-caption font-semibold text-muted [&_svg]:size-3">
        {icon}
        {title}
      </h3>
      <ul className="grid gap-px">
        {pages.map((page) => (
          <li key={page.id}>
            <button
              type="button"
              onClick={() => actions.onOpen(page)}
              aria-current={actions.selectedId === page.id ? "page" : undefined}
              className={cn(
                "flex min-h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-[14px] text-ink-2 outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)",
                actions.selectedId === page.id && "text-ink"
              )}
            >
              <DocIcon
                icon={page.icon}
                kind={page.kind}
                className={cn(
                  "size-[17px]",
                  page.icon ? "text-moss" : "text-muted"
                )}
              />
              <span className="min-w-0 flex-1 truncate">{titleOf(page)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function NewPageMenu({
  templates,
  onCreate,
}: {
  templates: DocTemplate[]
  onCreate: (choice: NewPageChoice) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <Plus weight="bold" />
          New
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem onSelect={() => onCreate({ kind: "PAGE" })}>
          <File /> Blank page
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onCreate({ kind: "FOLDER" })}>
          <FolderSimplePlus /> Folder
        </DropdownMenuItem>
        {templates.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>From a template</DropdownMenuLabel>
            {templates.map((template) => (
              <DropdownMenuItem
                key={template.template}
                onSelect={() =>
                  onCreate({ kind: "PAGE", template: template.template })
                }
              >
                <DocIcon icon={template.icon} className="text-moss" />
                {template.name}
              </DropdownMenuItem>
            ))}
          </>
        ) : (
          <DropdownMenuItem disabled>
            <NotePencil /> Templates are loading
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
