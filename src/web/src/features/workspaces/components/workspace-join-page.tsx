import { CircleNotch } from "@phosphor-icons/react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import { ApiError } from "@/lib/api"
import { forgetInvite } from "@/lib/pending-invite"
import { toast } from "@/lib/toast"

/** Where an invite link lands once signed in: joins the workspace, then opens it. */
export function WorkspaceJoinPage({ code }: { code: string }) {
  const { join } = useWorkspaces()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const hasStarted = useRef(false)

  useEffect(() => {
    if (hasStarted.current) {
      return
    }

    hasStarted.current = true
    forgetInvite()
    join(code)
      .then((workspace) => {
        toast({ message: `You joined ${workspace.name}` })
        void navigate("/app", { replace: true })
      })
      .catch((joinError: unknown) =>
        setError(
          joinError instanceof ApiError
            ? (joinError.errors?.InviteCode?.[0] ?? joinError.message)
            : "The invitation could not be used."
        )
      )
  }, [code, join, navigate])

  return (
    <main className="grid min-h-svh place-items-center px-5 py-10 text-ink ambient">
      <div className="grid w-full max-w-[420px] animate-rise justify-items-center gap-7 text-center">
        <Logo size={32} />
        {error ? (
          <section
            aria-labelledby="join-title"
            className="grid w-full gap-4 rounded-xl p-6 glass sm:p-8"
          >
            <h1 id="join-title" className="font-display text-title-2">
              This invitation does not work
            </h1>
            <p role="alert" className="text-body text-ink-2">
              {error} Ask your teammate for a new link.
            </p>
            <Button asChild variant="primary" className="justify-self-center">
              <Link to="/app">Go to Coordina</Link>
            </Button>
          </section>
        ) : (
          <p
            role="status"
            className="flex items-center gap-2 text-body text-ink-2"
          >
            <CircleNotch className="size-4 animate-spin" aria-hidden />
            Joining the workspace…
          </p>
        )}
      </div>
    </main>
  )
}
