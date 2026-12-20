import { Check, Copy, LinkSimple } from "@phosphor-icons/react"
import { useState } from "react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import type { WorkspaceInvite } from "@/types/workspace"
import { uiLocale } from "@/lib/locale"
import { inviteLink } from "@/lib/pending-invite"
import { toast } from "@/lib/toast"

export function WorkspaceInvitePanel() {
  const { activeWorkspace, createInvite, isMutating } = useWorkspaces()
  const [invite, setInvite] = useState<WorkspaceInvite | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleCreateInvite() {
    if (!activeWorkspace) {
      return
    }

    setError(null)

    try {
      setInvite(await createInvite(activeWorkspace.id))
    } catch (createError) {
      if (createError instanceof ApiError) {
        setError(createError.message)
        return
      }

      setError("The invite link could not be created.")
    }
  }

  async function copyInvite() {
    if (!invite) {
      return
    }

    try {
      await navigator.clipboard.writeText(inviteLink(invite.code))
      setCopied(true)
      toast({ message: "Invite link copied" })
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      setError("The link could not be copied. Select it and copy it instead.")
    }
  }

  if (activeWorkspace?.role !== "OWNER") {
    return null
  }

  return (
    <SettingsSection
      title="Invite people"
      description="Send a link. Whoever opens it signs up or signs in, then lands in this workspace as a member."
    >
      {invite ? (
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <code
              aria-label="Invite link"
              className="flex h-11 min-w-0 flex-1 items-center overflow-x-auto rounded-md border border-line bg-surface-2 px-3.5 font-mono text-data whitespace-nowrap select-all"
            >
              {inviteLink(invite.code)}
            </code>
            <Button
              type="button"
              variant="primary"
              onClick={() => void copyInvite()}
            >
              {copied ? <Check weight="bold" /> : <Copy />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          <p className="text-caption text-muted">
            Works once, for one person, until{" "}
            {new Intl.DateTimeFormat(uiLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(invite.expiresAt))}
            . Make one link per person.
          </p>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        variant={invite ? "ghost" : "primary"}
        className="w-fit"
        loading={isMutating}
        onClick={() => void handleCreateInvite()}
      >
        <LinkSimple />
        {invite ? "Make another link" : "Create an invite link"}
      </Button>
    </SettingsSection>
  )
}
