import { ArrowCounterClockwise, Trash } from "@phosphor-icons/react"
import { useCallback, useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  deleteDocPage,
  listDocTrash,
  restoreDocPage,
  type DocsScope,
} from "@/features/docs/api/docs-api"
import { DocIcon } from "@/features/docs/components/doc-icon"
import { titleOf } from "@/features/docs/model/doc-tree"
import { ApiError } from "@/lib/api"
import { toast } from "@/lib/toast"
import type { DocPageSummary } from "@/types/doc"

/** What was put in the trash, to restore or, for its author and owners, delete for good. */
export function DocTrashDialog({
  scope,
  onClose,
  onChanged,
}: {
  scope: DocsScope
  onClose: () => void
  onChanged: () => void
}) {
  const [pages, setPages] = useState<DocPageSummary[] | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  const load = useCallback(async () => {
    setPages(await listDocTrash(scope).catch(() => []))
  }, [scope])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const run = async (action: Promise<unknown>, done: string) => {
    try {
      await action
      toast({ message: done })
      onChanged()
      await load()
    } catch (error) {
      toast({
        message:
          error instanceof ApiError
            ? error.message
            : "The trash could not be changed.",
      })
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Trash</DialogTitle>
          <DialogDescription>
            A page comes back with the subpages it took along.
          </DialogDescription>
        </DialogHeader>
        {pages === null ? (
          <p className="text-caption text-muted">Loading…</p>
        ) : pages.length === 0 ? (
          <p className="py-6 text-center text-body text-ink-2">
            The trash is empty.
          </p>
        ) : (
          <ul className="grid gap-1">
            {pages.map((page) => (
              <li
                key={page.id}
                className="flex items-center gap-3 rounded-sm px-2 py-1.5 hover:bg-tray"
              >
                <DocIcon
                  icon={page.icon}
                  kind={page.kind}
                  className="size-[18px] text-muted"
                />
                <span className="min-w-0 flex-1 truncate text-body">
                  {titleOf(page)}
                </span>
                {confirming === page.id ? (
                  <>
                    <span className="text-caption text-danger">
                      Delete for good?
                    </span>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setConfirming(null)}
                    >
                      Keep
                    </Button>
                    <Button
                      size="xs"
                      variant="danger"
                      onClick={() =>
                        void run(
                          deleteDocPage(scope, page.id),
                          `${titleOf(page)} deleted`
                        )
                      }
                    >
                      Delete
                    </Button>
                  </>
                ) : (
                  <>
                    {page.permission !== "VIEW" ? (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          void run(
                            restoreDocPage(scope, page.id),
                            `${titleOf(page)} restored`
                          )
                        }
                      >
                        <ArrowCounterClockwise />
                        Restore
                      </Button>
                    ) : null}
                    {page.permission === "MANAGE" ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setConfirming(page.id)}
                        aria-label={`Delete ${titleOf(page)} for good`}
                      >
                        <Trash />
                      </Button>
                    ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
