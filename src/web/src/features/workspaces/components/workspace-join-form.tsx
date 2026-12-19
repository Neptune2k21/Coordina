import { ArrowRight } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError } from "@/lib/api"
import { useWorkspaces } from "@/features/workspaces/workspace-context"

export function WorkspaceJoinForm({
  id = "join-workspace",
  onJoined,
}: {
  id?: string
  onJoined?: () => void
}) {
  const { isMutating, join } = useWorkspaces()
  const [inviteCode, setInviteCode] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      await join(inviteCode)
      setInviteCode("")
      onJoined?.()
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.errors?.InviteCode?.[0] ?? submitError.message)
        return
      }

      setError("Workspace could not be joined.")
    }
  }

  return (
    <form className="grid gap-2" onSubmit={(event) => void handleSubmit(event)}>
      <Label htmlFor={id}>Invitation code</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          value={inviteCode}
          onChange={(event) => setInviteCode(event.target.value)}
          placeholder="A1B2C3D4E5F6"
          autoComplete="off"
          spellCheck={false}
          className="font-mono tracking-[0.12em]"
        />
        <Button type="submit" variant="primary" loading={isMutating}>
          <ArrowRight />
          Join
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
    </form>
  )
}
