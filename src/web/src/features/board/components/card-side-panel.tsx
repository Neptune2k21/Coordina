import { CopySimple, Trash } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { userLabel } from "@/features/board/model/board-format"
import { CardCommentsSection } from "@/features/board/components/card-comments-section"
import { CardDependenciesSection } from "@/features/board/components/card-dependencies-section"
import {
  CardDetailsFields,
  CardTextFields,
} from "@/features/board/components/card-details-fields"
import { CopyCardLink } from "@/features/board/components/copy-card-link"
import { CardSubtasksSection } from "@/features/board/components/card-subtasks-section"
import { useCardPanelForm } from "@/features/board/hooks/use-card-panel-form"
import type {
  BoardCard,
  BoardCardComment,
  BoardCardDependencyAnalysis,
  BoardCardInput,
  BoardCardSubtask,
} from "@/types/task"
import { dateAndTime } from "@/lib/dates"
import type { WorkspaceMember } from "@/types/workspace"

type CardSidePanelProps = {
  availableLabels: string[]
  canDelete: boolean
  canDeleteAnyComment: boolean
  card: BoardCard | null
  currentUserId: string | null
  dependencyAnalysis: BoardCardDependencyAnalysis | null
  dependencyCandidates: BoardCard[]
  /** The decisions and pages about this card. */
  docs?: ReactNode
  isLoadingDependencyAnalysis: boolean
  isReadOnly: boolean
  isSaving: boolean
  listTitle?: string
  members: WorkspaceMember[]
  projectId: string
  onAddComment: (card: BoardCard, body: string) => Promise<void>
  onAddDependency: (card: BoardCard, dependsOnCardId: string) => Promise<void>
  onClose: () => void
  onCreateSubtask: (card: BoardCard, title: string) => Promise<void>
  onDelete: (card: BoardCard) => void
  onDeleteComment: (card: BoardCard, comment: BoardCardComment) => Promise<void>
  onDeleteDependency: (
    card: BoardCard,
    dependsOnCardId: string
  ) => Promise<void>
  onDeleteSubtask: (card: BoardCard, subtask: BoardCardSubtask) => Promise<void>
  onDuplicate: (card: BoardCard) => void
  onEditComment: (
    card: BoardCard,
    comment: BoardCardComment,
    body: string
  ) => Promise<void>
  onSave: (card: BoardCard, input: BoardCardInput) => Promise<void>
  onUpdateSubtask: (
    card: BoardCard,
    subtask: BoardCardSubtask,
    input: { title?: string; isCompleted?: boolean }
  ) => Promise<void>
}

export function CardSidePanel({
  availableLabels,
  canDelete,
  canDeleteAnyComment,
  card,
  currentUserId,
  dependencyAnalysis,
  dependencyCandidates,
  docs,
  isLoadingDependencyAnalysis,
  isReadOnly,
  isSaving,
  listTitle,
  members,
  onAddComment,
  onAddDependency,
  onClose,
  onCreateSubtask,
  onDelete,
  onDeleteComment,
  onDeleteDependency,
  onDeleteSubtask,
  onDuplicate,
  onEditComment,
  onSave,
  onUpdateSubtask,
  projectId,
}: CardSidePanelProps) {
  const form = useCardPanelForm({
    availableLabels,
    card,
    isReadOnly,
    onAddComment,
    onAddDependency,
    onCreateSubtask,
    onSave,
  })
  const {
    addComment,
    addDependency,
    addSubtask,
    commentInput,
    dependencyId,
    flush,
    hasChanges,
    isCompleted,
    saveState,
    setCommentInput,
    setDependencyId,
    setSubtaskInput,
    submit,
    subtaskInput,
  } = form

  if (!card) {
    return null
  }

  const saveStatus = isReadOnly
    ? "Read only"
    : form.error
      ? form.error
      : saveState === "saving"
        ? "Saving…"
        : saveState === "saved"
          ? "Saved"
          : hasChanges
            ? "Editing"
            : undefined

  return (
    <Sheet
      open={card !== null}
      onOpenChange={(open) => {
        if (!open) {
          void flush().finally(onClose)
        }
      }}
    >
      <SheetContent
        // The panel rather than its first button, which copies the card's link.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement)
            event.currentTarget.focus()
        }}
        // Going elsewhere from the keyboard does not close the panel first.
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) void flush()
        }}
        kicker={
          <span className="flex items-center gap-1.5">
            <CopyCardLink card={card} projectId={projectId} />
            {listTitle}
          </span>
        }
        title={card.title}
        hideTitle
        description={
          saveStatus ? (
            <span
              role="status"
              className={form.error ? "text-danger" : "text-muted"}
            >
              {saveStatus}
            </span>
          ) : undefined
        }
        className="w-[min(560px,calc(100%-1.5rem))]"
        footer={
          isReadOnly ? undefined : (
            <>
              {canDelete ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="mr-auto"
                  disabled={isSaving}
                  onClick={() => onDelete(card)}
                >
                  <Trash />
                  Delete card
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={() => onDuplicate(card)}
              >
                <CopySimple />
                Duplicate
              </Button>
            </>
          )
        }
      >
        <CardTextFields form={form} isReadOnly={isReadOnly} />

        <section className="-mt-2 grid gap-1">
          <Checkbox
            checked={isCompleted}
            disabled={isReadOnly || isSaving}
            onCheckedChange={(done) => void submit(done)}
            label={isCompleted ? "Done" : "Mark done"}
          />
          {card.completedBy ? (
            <p className="pl-8 text-caption text-muted">
              Done by {userLabel(card.completedBy)}
              {card.completedAt ? ` on ${dateAndTime(card.completedAt)}` : ""}
            </p>
          ) : null}
        </section>

        <CardDetailsFields
          form={form}
          isReadOnly={isReadOnly}
          members={members}
        />

        <CardDependenciesSection
          addDependency={addDependency}
          card={card}
          dependencyAnalysis={dependencyAnalysis}
          dependencyCandidates={dependencyCandidates}
          dependencyId={dependencyId}
          isLoadingDependencyAnalysis={isLoadingDependencyAnalysis}
          isReadOnly={isReadOnly}
          isSaving={isSaving}
          onDeleteDependency={onDeleteDependency}
          setDependencyId={setDependencyId}
        />
        <CardSubtasksSection
          addSubtask={addSubtask}
          card={card}
          isReadOnly={isReadOnly}
          isSaving={isSaving}
          onDeleteSubtask={onDeleteSubtask}
          onUpdateSubtask={onUpdateSubtask}
          setSubtaskInput={setSubtaskInput}
          subtaskInput={subtaskInput}
        />
        {docs}
        <CardCommentsSection
          addComment={addComment}
          canDeleteAnyComment={canDeleteAnyComment}
          card={card}
          commentInput={commentInput}
          currentUserId={currentUserId}
          isReadOnly={isReadOnly}
          isSaving={isSaving}
          onDeleteComment={onDeleteComment}
          onEditComment={onEditComment}
          setCommentInput={setCommentInput}
        />
      </SheetContent>
    </Sheet>
  )
}
