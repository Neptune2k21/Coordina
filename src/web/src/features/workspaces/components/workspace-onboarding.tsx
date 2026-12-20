import { ArrowRight } from "@phosphor-icons/react"
import { useState } from "react"
import { useNavigate } from "react-router"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/features/auth"
import { WorkspaceJoinForm } from "@/features/workspaces/components/workspace-join-form"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import { ApiError } from "@/lib/api"

function suggestedName(fullName: string | null | undefined) {
  const first = fullName?.trim().split(/\s+/)[0]
  return first ? `${first}'s team` : ""
}

/** The first screen after signing up: name the workspace, then plan the first project. */
export function WorkspaceOnboarding() {
  const { session } = useAuth()
  const { create, isMutating } = useWorkspaces()
  const navigate = useNavigate()
  const [name, setName] = useState(() => suggestedName(session?.user.name))
  const [error, setError] = useState<string | null>(null)
  const [isJoining, setIsJoining] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      await create(name)
      void navigate("/app/projects?new=1", { replace: true })
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? (submitError.errors?.name?.[0] ?? submitError.message)
          : "The workspace could not be created."
      )
    }
  }

  return (
    <main className="grid min-h-svh place-items-center px-5 py-10 text-ink ambient">
      <div className="grid w-full max-w-[460px] animate-rise gap-7">
        <Logo size={32} className="justify-self-center" />
        <section
          aria-labelledby="onboarding-title"
          className="grid gap-6 rounded-xl p-6 glass sm:p-8"
        >
          {isJoining ? (
            <>
              <header className="grid gap-1.5">
                <h1 id="onboarding-title" className="font-display text-title-1">
                  Join your team
                </h1>
                <p className="text-body text-ink-2">
                  Paste the invitation code a teammate sent you.
                </p>
              </header>
              <WorkspaceJoinForm onJoined={() => void navigate("/app")} />
            </>
          ) : (
            <>
              <header className="grid gap-1.5">
                <h1 id="onboarding-title" className="font-display text-title-1">
                  Name your workspace
                </h1>
                <p className="text-body text-ink-2">
                  Your projects and the people you invite live here. You can
                  rename it later.
                </p>
              </header>
              <form
                className="grid gap-4"
                noValidate
                onSubmit={(event) => void handleSubmit(event)}
              >
                <div className="grid gap-1.5">
                  <Label htmlFor="workspace-name">Workspace name</Label>
                  <Input
                    id="workspace-name"
                    value={name}
                    autoFocus
                    autoComplete="organization"
                    placeholder="Product team"
                    aria-invalid={Boolean(error)}
                    onChange={(event) => setName(event.target.value)}
                  />
                  {error ? (
                    <p role="alert" className="text-caption text-danger">
                      {error}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  loading={isMutating}
                  disabled={!name.trim()}
                >
                  Continue
                  <ArrowRight />
                </Button>
              </form>
            </>
          )}
        </section>
        <p className="text-center text-body text-ink-2">
          {isJoining ? "Starting fresh?" : "Joining a team?"}{" "}
          <button
            type="button"
            className="rounded-sm font-semibold text-moss underline-offset-4 outline-none hover:underline focus-visible:shadow-(--focus-ring)"
            onClick={() => {
              setError(null)
              setIsJoining((current) => !current)
            }}
          >
            {isJoining ? "Create a workspace" : "Use an invitation code"}
          </button>
        </p>
      </div>
    </main>
  )
}
