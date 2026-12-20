import { Globe, LockSimple, UsersThree, X } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { Avatar } from "@/components/ui/avatar"
import { Button, IconButton } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { NativeSelect } from "@/components/ui/native-select"
import {
  getDocSharing,
  updateDocSharing,
  type DocsScope,
} from "@/features/docs/api/docs-api"
import { titleOf } from "@/features/docs/model/doc-tree"
import { listWorkspaceMembers } from "@/features/workspaces"
import { ApiError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import type { DocGrant, DocPageAccess, DocPageSummary } from "@/types/doc"
import type { WorkspaceMember } from "@/types/workspace"

const accessChoices: Array<{
  value: DocPageAccess
  label: string
  detail: string
  icon: React.ReactNode
}> = [
  {
    value: "PROJECT_EDIT",
    label: "Everyone in the project can edit",
    detail: "The default for working documents.",
    icon: <UsersThree />,
  },
  {
    value: "PROJECT_VIEW",
    label: "Everyone in the project can read",
    detail: "Only you and the people below can change it.",
    icon: <Globe />,
  },
  {
    value: "INVITED_ONLY",
    label: "Only the people below",
    detail: "Private to you when nobody is invited.",
    icon: <LockSimple />,
  },
]

/**
 * Who may use a page besides its author and the owners. Read-only for people
 * who cannot manage the page.
 */
export function DocSharingDialog({
  scope,
  page,
  onClose,
  onSaved,
}: {
  scope: DocsScope
  page: DocPageSummary
  onClose: () => void
  onSaved: () => void
}) {
  const [access, setAccess] = useState<DocPageAccess>(page.access)
  const [people, setPeople] = useState<DocGrant[] | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const canManage = page.permission === "MANAGE"

  useEffect(() => {
    let isCurrent = true
    void Promise.all([
      getDocSharing(scope, page.id),
      listWorkspaceMembers(scope.accessToken, scope.workspaceId),
    ])
      .then(([sharing, workspaceMembers]) => {
        if (!isCurrent) return
        setAccess(sharing.access)
        setPeople(sharing.people)
        setMembers(workspaceMembers)
      })
      .catch(() => isCurrent && setPeople([]))
    return () => {
      isCurrent = false
    }
  }, [page.id, scope])

  const nameOf = (userId: string) => {
    const member = members.find((candidate) => candidate.userId === userId)
    return member?.name ?? member?.email ?? "Former member"
  }
  const invitable = members.filter(
    (member) =>
      member.userId !== page.createdById &&
      !people?.some((person) => person.userId === member.userId)
  )

  const save = async () => {
    setIsSaving(true)
    try {
      await updateDocSharing(scope, page.id, access, people ?? [])
      toast({ message: "Sharing updated" })
      onSaved()
      onClose()
    } catch (error) {
      toast({
        message:
          error instanceof ApiError
            ? error.message
            : "Sharing could not be updated.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Share {titleOf(page)}</DialogTitle>
          <DialogDescription>
            Its author and the owners of the workspace and project always have
            full access. Subpages are never more open than this page.
          </DialogDescription>
        </DialogHeader>

        <fieldset disabled={!canManage} className="grid gap-1.5">
          <legend className="mb-1.5 text-label text-ink-2">
            General access
          </legend>
          {accessChoices.map((choice) => (
            <label
              key={choice.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 transition-colors duration-(--dur-state) has-checked:border-moss has-checked:bg-moss-soft [&_svg]:mt-0.5 [&_svg]:size-[18px] [&_svg]:text-moss",
                !canManage && "cursor-default"
              )}
            >
              <input
                type="radio"
                name="access"
                value={choice.value}
                checked={access === choice.value}
                onChange={() => setAccess(choice.value)}
                className="sr-only"
              />
              {choice.icon}
              <span className="grid gap-0.5">
                <span className="text-body-strong">{choice.label}</span>
                <span className="text-caption text-ink-2">{choice.detail}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <section aria-label="Invited people" className="grid gap-2">
          <h3 className="text-label text-ink-2">Invited people</h3>
          {people === null ? (
            <p className="text-caption text-muted">Loading…</p>
          ) : people.length === 0 ? (
            <p className="text-caption text-muted">Nobody is invited yet.</p>
          ) : (
            <ul className="grid gap-1">
              {people.map((person) => (
                <li key={person.userId} className="flex items-center gap-3">
                  <Avatar name={nameOf(person.userId)} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-body">
                    {nameOf(person.userId)}
                  </span>
                  <NativeSelect
                    aria-label={`What ${nameOf(person.userId)} can do`}
                    value={person.permission}
                    disabled={!canManage}
                    onChange={(event) =>
                      setPeople(
                        people.map((entry) =>
                          entry.userId === person.userId
                            ? {
                                ...entry,
                                permission: event.target
                                  .value as DocGrant["permission"],
                              }
                            : entry
                        )
                      )
                    }
                    className="h-9 w-32"
                  >
                    <option value="VIEW">Can read</option>
                    <option value="EDIT">Can edit</option>
                  </NativeSelect>
                  {canManage ? (
                    <IconButton
                      size="sm"
                      label={`Remove ${nameOf(person.userId)}`}
                      icon={<X />}
                      onClick={() =>
                        setPeople(
                          people.filter(
                            (entry) => entry.userId !== person.userId
                          )
                        )
                      }
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {canManage && invitable.length > 0 ? (
            <NativeSelect
              aria-label="Invite a member"
              value=""
              onChange={(event) =>
                event.target.value &&
                setPeople([
                  ...(people ?? []),
                  { userId: event.target.value, permission: "VIEW" },
                ])
              }
              className="h-9"
            >
              <option value="">Invite a member…</option>
              {invitable.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name ?? member.email}
                </option>
              ))}
            </NativeSelect>
          ) : null}
        </section>

        <DialogFooter>
          {canManage ? (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => void save()}
                aria-busy={isSaving}
                disabled={isSaving || people === null}
              >
                Save
              </Button>
            </>
          ) : (
            <p className="text-caption text-muted">
              Only the page's author and the owners can change who has access.
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
