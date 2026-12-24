import {
  ArrowsInLineHorizontal,
  ArrowsOutLineHorizontal,
  CaretRight,
  CheckCircle,
  CircleNotch,
  ShareNetwork,
  Star,
  WarningCircle,
} from "@phosphor-icons/react"
import { useCallback, useEffect, useState } from "react"

import { Tag } from "@/components/ui/badge"
import { Button, IconButton } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { DocsScope } from "@/features/docs/api/docs-api"
import {
  AddCoverButton,
  DocCoverBanner,
} from "@/features/docs/components/doc-cover"
import { DocBacklinks } from "@/features/docs/components/doc-backlinks"
import { DocEditor } from "@/features/docs/components/doc-editor"
import { DocIcon, DocIconPicker } from "@/features/docs/components/doc-icon"
import { DocProgressBar } from "@/features/docs/components/doc-progress-bar"
import { useDocFiles } from "@/features/docs/hooks/use-doc-files"
import { useDocPage } from "@/features/docs/hooks/use-doc-page"
import type { DocPassage } from "@/features/docs/model/doc-passage"
import { ancestorsOf, titleOf, untitled } from "@/features/docs/model/doc-tree"
import type { ProjectLinks } from "@/features/docs/model/project-links"
import { useAutosave, type AutosaveStatus } from "@/lib/use-autosave"
import { cn } from "@/lib/utils"
import type { DocPageSummary } from "@/types/doc"

type DocPageViewProps = {
  scope: DocsScope
  pageId: string
  pages: DocPageSummary[]
  /** What the page can mention, as it is now. */
  links: ProjectLinks
  /** What a search found in the page, to open it there. */
  passage?: DocPassage
  onRefreshLinks: () => void
  isFavourite: boolean
  onOpen: (page: DocPageSummary) => void
  onOpenCard: (cardId: string) => void
  onFavourite: (page: DocPageSummary, isFavourite: boolean) => void
  onShare: (page: DocPageSummary) => void
  onDetailsSaved: (summary: DocPageSummary) => void
}

/** One page: where it sits, its icon and title, and its document. */
export function DocPageView({
  scope,
  pageId,
  pages,
  links,
  passage,
  onRefreshLinks,
  isFavourite,
  onOpen,
  onOpenCard,
  onFavourite,
  onShare,
  onDetailsSaved,
}: DocPageViewProps) {
  const doc = useDocPage(scope, pageId, onDetailsSaved)
  const files = useDocFiles(scope, pageId)
  const { flush } = doc

  // Leaving the page or the tab saves what is still waiting.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && void flush()
    document.addEventListener("visibilitychange", onHide)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      void flush()
    }
  }, [flush])

  if (doc.error) {
    return (
      <p className="px-2 py-16 text-center text-body text-ink-2">{doc.error}</p>
    )
  }

  if (!doc.page) {
    return <DocPageSkeleton />
  }

  const summary = doc.page.page
  const canEdit =
    summary.permission !== "VIEW" && doc.lock === null && !summary.trashedAt
  const isFull = summary.width === "FULL"

  return (
    <article className="grid gap-6">
      {summary.cover ? (
        <DocCoverBanner
          cover={summary.cover}
          files={files}
          canEdit={canEdit}
          onChange={(cover) => void doc.updateDetails({ cover })}
        />
      ) : null}
      <header className="flex flex-wrap items-center gap-2">
        <Breadcrumbs
          pages={ancestorsOf(pages, pageId)}
          current={summary}
          onOpen={onOpen}
        />
        <div className="ml-auto flex items-center gap-1">
          <SaveStatus
            status={doc.saveStatus}
            onRetry={() => void doc.flush()}
          />
          {summary.permission === "VIEW" ? <Tag>Can read</Tag> : null}
          <IconButton
            size="sm"
            label={isFavourite ? "Remove from favourites" : "Add to favourites"}
            icon={
              <Star
                weight={isFavourite ? "fill" : "regular"}
                className={cn(isFavourite && "text-warn")}
              />
            }
            onClick={() => onFavourite(summary, !isFavourite)}
          />
          {canEdit ? (
            <IconButton
              size="sm"
              label={isFull ? "Readable width" : "Full width"}
              icon={
                isFull ? (
                  <ArrowsInLineHorizontal />
                ) : (
                  <ArrowsOutLineHorizontal />
                )
              }
              onClick={() =>
                void doc.updateDetails({ width: isFull ? "READABLE" : "FULL" })
              }
            />
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onShare(summary)}
          >
            <ShareNetwork />
            Share
          </Button>
        </div>
      </header>

      <div
        className={cn(
          "mx-auto grid w-full gap-2",
          isFull ? "max-w-none" : "max-w-[720px]"
        )}
      >
        {doc.lock ? <LockNotice lock={doc.lock} /> : null}
        {canEdit && !summary.cover ? (
          <AddCoverButton
            files={files}
            onChange={(cover) => void doc.updateDetails({ cover })}
          />
        ) : null}
        <DocIconPicker
          icon={summary.icon}
          kind={summary.kind}
          disabled={!canEdit}
          onChange={(icon) => void doc.updateDetails({ icon })}
          className="-ml-2"
        />
        <TitleField
          title={summary.title}
          isEditable={canEdit}
          onSave={(title) => doc.updateDetails({ title })}
        />
        <DocProgressBar
          content={doc.content ?? doc.page.content}
          links={links}
        />
        <DocEditor
          label={`Content of ${titleOf(summary)}`}
          initialContent={doc.page.content}
          isEditable={canEdit}
          files={files}
          onChange={doc.setContent}
          passage={passage}
          project={{
            pageId,
            links,
            refresh: onRefreshLinks,
            onOpen: (kind, id) => {
              if (kind === "card") return onOpenCard(id)
              const page = links.pages.get(id)
              if (page) onOpen(page)
            },
          }}
          className="pt-3"
        />
        <DocBacklinks scope={scope} pageId={pageId} onOpen={onOpen} />
      </div>
    </article>
  )
}

function TitleField({
  title,
  isEditable,
  onSave,
}: {
  title: string
  isEditable: boolean
  onSave: (title: string) => Promise<unknown>
}) {
  const [value, setValue] = useState(title)
  const save = useCallback((next: string) => onSave(next.trim()), [onSave])
  const { flush } = useAutosave(value, save, { delay: 500 })

  useEffect(() => () => void flush(), [flush])

  return (
    <textarea
      value={value}
      readOnly={!isEditable}
      rows={1}
      maxLength={200}
      placeholder={untitled}
      aria-label="Title"
      onChange={(event) => setValue(event.target.value.replace(/\n/g, " "))}
      onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      className="[field-sizing:content] w-full resize-none bg-transparent font-display text-[40px] leading-[1.1] font-bold tracking-[-0.035em] text-ink outline-none placeholder:text-line-control"
    />
  )
}

function Breadcrumbs({
  pages,
  current,
  onOpen,
}: {
  pages: DocPageSummary[]
  current: DocPageSummary
  onOpen: (page: DocPageSummary) => void
}) {
  return (
    <nav aria-label="Breadcrumbs" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[14px] text-muted">
        {pages.map((page) => (
          <li key={page.id} className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              disabled={page.kind === "FOLDER"}
              onClick={() => onOpen(page)}
              className="flex min-w-0 items-center gap-1.5 rounded-[6px] px-1.5 py-0.5 outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) disabled:hover:bg-transparent disabled:hover:text-muted"
            >
              <DocIcon icon={page.icon} kind={page.kind} className="size-4" />
              <span className="max-w-40 truncate">{titleOf(page)}</span>
            </button>
            <CaretRight aria-hidden className="size-3 shrink-0" />
          </li>
        ))}
        <li
          aria-current="page"
          className="flex min-w-0 items-center gap-1.5 px-1.5 text-ink-2"
        >
          <DocIcon icon={current.icon} kind={current.kind} className="size-4" />
          <span className="truncate">{titleOf(current)}</span>
        </li>
      </ol>
    </nav>
  )
}

function SaveStatus({
  status,
  onRetry,
}: {
  status: AutosaveStatus
  onRetry: () => void
}) {
  if (status === "idle") return null

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold text-danger outline-none hover:bg-danger-soft focus-visible:shadow-(--focus-ring)"
      >
        <WarningCircle aria-hidden className="size-3.5" />
        Not saved · Retry
      </button>
    )
  }

  return (
    <span
      role="status"
      className="flex items-center gap-1.5 px-2 text-caption text-muted"
    >
      {status === "saving" ? (
        <CircleNotch aria-hidden className="size-3.5 animate-spin" />
      ) : (
        <CheckCircle aria-hidden className="size-3.5 text-moss" />
      )}
      {status === "saving" ? "Saving" : "Saved"}
    </span>
  )
}

function LockNotice({ lock }: { lock: "conflict" | "outdated" }) {
  return (
    <div
      role="alert"
      className="mb-2 flex flex-wrap items-center gap-3 rounded-md bg-warn-soft px-4 py-3 text-body text-ink"
    >
      <WarningCircle aria-hidden className="size-5 shrink-0 text-warn" />
      <p className="min-w-0 flex-1">
        {lock === "conflict"
          ? "Someone saved this page while you were writing. Copy what you wrote, then reload to continue from their version."
          : "This page was saved by a newer version of Coordina. Reload to edit it."}
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => window.location.reload()}
      >
        Reload
      </Button>
    </div>
  )
}

function DocPageSkeleton() {
  return (
    <div aria-busy className="mx-auto grid w-full max-w-[720px] gap-4 pt-10">
      <Skeleton className="size-12 rounded-md" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  )
}
