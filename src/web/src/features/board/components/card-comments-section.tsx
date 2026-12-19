import { PencilSimple, Trash } from "@phosphor-icons/react"
import { useState } from "react"

import { Avatar } from "@/components/ui/avatar"
import { Button, IconButton } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Textarea } from "@/components/ui/textarea"
import { formatDateTime, userLabel } from "@/features/board/model/board-format"
import type { BoardCard, BoardCardComment } from "@/types/task"

type CardCommentsSectionProps = {
  addComment: () => Promise<void>
  canDeleteAnyComment: boolean
  card: BoardCard
  commentInput: string
  currentUserId: string | null
  isReadOnly: boolean
  isSaving: boolean
  onDeleteComment: (card: BoardCard, comment: BoardCardComment) => Promise<void>
  onEditComment: (
    card: BoardCard,
    comment: BoardCardComment,
    body: string
  ) => Promise<void>
  setCommentInput: (value: string) => void
}

export function CardCommentsSection({
  addComment,
  canDeleteAnyComment,
  card,
  commentInput,
  currentUserId,
  isReadOnly,
  isSaving,
  onDeleteComment,
  onEditComment,
  setCommentInput,
}: CardCommentsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")

  function startEditing(comment: BoardCardComment) {
    setEditingId(comment.id)
    setDraft(comment.body)
  }

  async function saveEdit(comment: BoardCardComment) {
    await onEditComment(card, comment, draft)
    setEditingId(null)
  }

  return (
    <section className="grid gap-3" aria-labelledby="card-comments">
      <h3 id="card-comments" className="text-label text-ink-2">
        Comments
      </h3>
      {card.comments.length > 0 ? (
        <ol className="grid gap-4">
          {card.comments.map((comment) => {
            const isOwn = comment.author.userId === currentUserId
            const canEdit = !isReadOnly && isOwn
            const canDelete = !isReadOnly && (isOwn || canDeleteAnyComment)
            const author = userLabel(comment.author)

            return (
              <li
                key={comment.id}
                className="group/comment grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5"
              >
                <Avatar name={author} size="sm" decorative className="mt-0.5" />
                <div className="grid gap-1">
                  <div className="flex min-h-6 items-center gap-2 text-caption text-muted">
                    <span className="text-label text-ink">{author}</span>
                    <span>{formatDateTime(comment.createdAt)}</span>
                    {comment.editedAt ? (
                      <span
                        title={`Edited ${formatDateTime(comment.editedAt)}`}
                      >
                        (edited)
                      </span>
                    ) : null}
                    {editingId !== comment.id && (canEdit || canDelete) ? (
                      <span className="ml-auto flex gap-0.5 opacity-0 transition-opacity group-focus-within/comment:opacity-100 group-hover/comment:opacity-100">
                        {canEdit ? (
                          <IconButton
                            label="Edit comment"
                            size="sm"
                            icon={<PencilSimple />}
                            disabled={isSaving}
                            onClick={() => startEditing(comment)}
                          />
                        ) : null}
                        {canDelete ? (
                          <IconButton
                            label="Delete comment"
                            size="sm"
                            icon={<Trash />}
                            disabled={isSaving}
                            onClick={() => void onDeleteComment(card, comment)}
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                  {editingId === comment.id ? (
                    <div className="grid gap-2">
                      <Textarea
                        aria-label="Edit comment text"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        className="min-h-16"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          disabled={
                            !draft.trim() ||
                            draft.trim() === comment.body ||
                            isSaving
                          }
                          onClick={() => void saveEdit(comment)}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-body whitespace-pre-wrap">
                      {comment.body}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      ) : isReadOnly ? (
        <p className="text-body text-muted">No comments.</p>
      ) : null}
      {!isReadOnly ? (
        <div className="grid gap-2 rounded-md border border-line bg-surface p-2 focus-within:shadow-(--focus-ring)">
          <textarea
            aria-label="Write a comment"
            value={commentInput}
            onChange={(event) => setCommentInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                (event.metaKey || event.ctrlKey) &&
                commentInput.trim()
              ) {
                event.preventDefault()
                void addComment()
              }
            }}
            placeholder="Write a comment"
            className="field-sizing-content min-h-14 resize-none bg-transparent px-1.5 py-1 text-body outline-none placeholder:text-muted"
          />
          <div className="flex items-center justify-end gap-3">
            <span className="text-caption text-muted max-sm:hidden">
              <Kbd>⌘</Kbd> <Kbd>Enter</Kbd>
            </span>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={!commentInput.trim() || isSaving}
              onClick={() => void addComment()}
            >
              Comment
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
