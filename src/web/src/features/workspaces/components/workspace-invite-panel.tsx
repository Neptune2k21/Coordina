import { Check, Copy, Ticket } from "@phosphor-icons/react"
import { useState } from "react"

import { SettingsSection } from "@/components/layout/settings-section"
import { Button, IconButton } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import type { WorkspaceInvite } from "@/types/workspace"
import { uiLocale } from "@/lib/locale"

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

      setError("Invitation code could not be created.")
    }
  }

  async function copyInvite() {
    if (!invite) {
      return
    }

    await navigator.clipboard.writeText(invite.code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  if (activeWorkspace?.role !== "OWNER") {
    return null
  }

  return (
    <SettingsSection
      title="Invite people"
      description="Generate a one-time code. The first person to redeem it joins as a member."
    >
      {invite ? (
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <code className="flex h-11 min-w-0 flex-1 items-center rounded-md border border-line bg-surface-2 px-3.5 font-mono text-data tracking-[0.14em] select-all">
              {invite.code}
            </code>
            <IconButton
              label={copied ? "Copied" : "Copy invitation code"}
              variant="secondary"
              icon={copied ? <Check weight="bold" /> : <Copy />}
              onClick={() => void copyInvite()}
            />
          </div>
          <p className="text-caption text-muted">
            Expires{" "}
            {new Intl.DateTimeFormat(uiLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(invite.expiresAt))}
            .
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
        variant={invite ? "secondary" : "primary"}
        className="w-fit"
        loading={isMutating}
        onClick={() => void handleCreateInvite()}
      >
        <Ticket />
        {invite ? "Generate another code" : "Generate code"}
      </Button>
    </SettingsSection>
  )
}
