import { CopySimple, Trash } from "@phosphor-icons/react"

import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { formatDateTime, userLabel } from "@/features/board/model/board-format"
import { CardCommentsSection } from "@/features/board/components/card-comments-section"
import { CardDependenciesSection } from "@/features/board/components/card-dependencies-section"
import { CardDetailsFields } from "@/features/board/components/card-details-fields"
import { CardSubtasksSection } from "@/features/board/components/card-subtasks-section"
import { useCardPanelForm } from "@/features/board/hooks/use-card-panel-form"
import type {
  BoardCard,
  BoardCardComment,
  BoardCardDependencyAnalysis,
  BoardCardInput,
  BoardCardSubtask,
} from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

type CardSidePanelProps = {
  availableLabels: string[]
  canDelete: boolean
  canDeleteAnyComment: boolean
  card: BoardCard | null
  currentUserId: string | null
  dependencyAnalysis: BoardCardDependencyAnalysis | null
  dependencyCandidates: BoardCard[]
  isLoadingDependencyAnalysis: boolean
  isReadOnly: boolean
  isSaving: boolean
  listTitle?: string
  members: WorkspaceMember[]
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
    assigneeIds,
    commentInput,
    dependencyId,
    flush,
    hasChanges,
    isCompleted,
    saveState,
    setAssigneeIds,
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
        kicker={listTitle}
        title={card.title}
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
        <section className="grid gap-1.5">
          <Checkbox
            checked={isCompleted}
            disabled={isReadOnly || isSaving}
            onCheckedChange={(done) => void submit(done)}
            label={isCompleted ? "Done" : "Mark done"}
          />
          {card.completedBy ? (
            <p className="pl-8 text-caption text-muted">
              Done by {userLabel(card.completedBy)}
              {card.completedAt
                ? ` on ${formatDateTime(card.completedAt)}`
                : ""}
            </p>
          ) : null}
        </section>

        <CardDetailsFields form={form} isReadOnly={isReadOnly} />

        <section className="grid gap-2" aria-labelledby="card-owners">
          <h3 id="card-owners" className="text-label text-ink-2">
            Owners
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {members.map((member) => {
              const active = assigneeIds.includes(member.userId)
              const name = member.name ?? member.email ?? "Workspace member"

              return (
                <button
                  key={member.userId}
                  type="button"
                  aria-pressed={active}
                  disabled={isReadOnly}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-label text-ink-2 transition-colors duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-(--focus-ring) disabled:pointer-events-none aria-pressed:border-moss aria-pressed:bg-moss-soft aria-pressed:text-moss"
                  onClick={() =>
                    setAssigneeIds((current) =>
                      active
                        ? current.filter((id) => id !== member.userId)
                        : [...current, member.userId]
                    )
                  }
                >
                  <Avatar name={name} size="sm" />
                  {name}
                </button>
              )
            })}
          </div>
        </section>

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
