import { Crown, SignOut, Trash } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Avatar } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { Button, IconButton } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { useAuth } from "@/features/auth"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import type { WorkspaceMember, WorkspaceRole } from "@/types/workspace"
import { roleLabel } from "@/features/workspaces/role-label"

const lastOwnerHint =
  "You are the last owner. Make another member an owner before you leave or step down."

export function WorkspaceMembersPanel() {
  const { session } = useAuth()
  const {
    activeWorkspace,
    changeMemberRole,
    isMutating,
    leave,
    listMembers,
    removeMember,
  } = useWorkspaces()
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false)
  const viewerIsOwner = activeWorkspace?.role === "OWNER"
  const ownerCount = members.filter((member) => member.role === "OWNER").length

  useEffect(() => {
    if (!activeWorkspace) {
      queueMicrotask(() => setMembers([]))
      return
    }

    let cancelled = false

    void listMembers(activeWorkspace.id)
      .then((nextMembers) => {
        if (!cancelled) {
          setMembers(nextMembers)
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Members failed to load."
          )
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeWorkspace, listMembers])

  async function run(action: () => Promise<void>, fallback: string) {
    setError(null)

    try {
      await action()
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : fallback)
    }
  }

  function handleRoleChange(member: WorkspaceMember, role: WorkspaceRole) {
    if (!activeWorkspace) {
      return
    }

    void run(async () => {
      const changed = await changeMemberRole(
        activeWorkspace.id,
        member.userId,
        role
      )
      setMembers((current) =>
        current.map((item) => (item.userId === changed.userId ? changed : item))
      )
    }, "The role could not be changed.")
  }

  function handleLeave() {
    if (!activeWorkspace) {
      return
    }

    if (!isConfirmingLeave) {
      setIsConfirmingLeave(true)
      return
    }

    void run(async () => {
      await leave(activeWorkspace.id)
    }, "You could not leave the workspace.")
    setIsConfirmingLeave(false)
  }

  async function handleRemove(member: WorkspaceMember) {
    if (!activeWorkspace) {
      return
    }

    setError(null)

    try {
      await removeMember(activeWorkspace.id, member.userId)
      setMembers((current) =>
        current.filter((item) => item.userId !== member.userId)
      )
    } catch (removeError) {
      if (removeError instanceof ApiError) {
        setError(removeError.message)
        return
      }

      setError("Member could not be removed.")
    }
  }

  return (
    <SettingsSection
      title="Members"
      description="Owners invite, promote and remove members. Anyone can leave; their cards are unassigned and their projects go to an owner."
    >
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
      <ul className="grid divide-y divide-line">
        {members.map((member) => {
          const name = member.name ?? member.email ?? member.userId
          const isMe = member.userId === session?.user.id
          const isLastOwner = member.role === "OWNER" && ownerCount === 1

          return (
            <li
              key={member.userId}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0"
            >
              <Avatar name={name} decorative />
              <div className="grid min-w-0 flex-1 basis-44">
                <p className="flex min-w-0 gap-1 text-body-strong">
                  <span className="truncate">{name}</span>
                  {isMe ? <span className="text-muted">(you)</span> : null}
                </p>
                <p className="truncate text-caption text-muted">
                  {member.email ?? member.userId}
                </p>
              </div>
              <Tag tone={member.role === "OWNER" ? "moss" : "neutral"}>
                {member.role === "OWNER" ? (
                  <Crown className="size-3.5" weight="fill" />
                ) : null}
                {roleLabel(member.role)}
              </Tag>
              <div className="flex items-center gap-1">
                {viewerIsOwner && !isMe ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isMutating}
                    onClick={() =>
                      handleRoleChange(
                        member,
                        member.role === "OWNER" ? "MEMBER" : "OWNER"
                      )
                    }
                  >
                    {member.role === "OWNER" ? "Make member" : "Make owner"}
                  </Button>
                ) : null}
                {isMe && member.role === "OWNER" && ownerCount > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => handleRoleChange(member, "MEMBER")}
                  >
                    Step down
                  </Button>
                ) : null}
                {isMe ? (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={isMutating || isLastOwner}
                    title={isLastOwner ? lastOwnerHint : undefined}
                    onClick={handleLeave}
                  >
                    <SignOut />
                    {isConfirmingLeave ? "Confirm leave" : "Leave"}
                  </Button>
                ) : null}
                {viewerIsOwner && member.role !== "OWNER" && !isMe ? (
                  <IconButton
                    label={`Remove ${member.name ?? member.userId}`}
                    size="sm"
                    icon={<Trash />}
                    className="text-danger"
                    disabled={isMutating}
                    onClick={() => void handleRemove(member)}
                  />
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {viewerIsOwner && ownerCount === 1 ? (
        <p className="text-caption text-muted">{lastOwnerHint}</p>
      ) : null}
    </SettingsSection>
  )
}
