import {
  Archive,
  ArrowCounterClockwise,
  CheckCircle,
  Trash,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ProjectAction } from "@/features/projects/use-projects"

type ProjectActionDialogProps = {
  action: ProjectAction | null
  isBusy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ProjectActionDialog({
  action,
  isBusy,
  onCancel,
  onConfirm,
}: ProjectActionDialogProps) {
  const title =
    action?.type === "archive"
      ? "Archive project"
      : action?.type === "restore"
        ? "Restore project"
        : action?.type === "complete"
          ? "Complete project"
          : "Delete project permanently"
  const confirmLabel = action?.type === "delete" ? "Delete project" : title
  const description =
    action?.type === "archive"
      ? "Archived projects are hidden from the default project list but remain accessible."
      : action?.type === "restore"
        ? "The project will return to the active project list."
        : action?.type === "complete"
          ? "A completed project becomes read-only for good: its board and settings can no longer change."
          : "This permanently removes the project and cannot be undone."

  return (
    <Dialog open={action !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={isBusy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={action?.type === "delete" ? "danger" : "primary"}
            loading={isBusy}
            onClick={onConfirm}
          >
            {action?.type === "restore" ? (
              <ArrowCounterClockwise />
            ) : action?.type === "delete" ? (
              <Trash />
            ) : action?.type === "complete" ? (
              <CheckCircle />
            ) : (
              <Archive />
            )}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
