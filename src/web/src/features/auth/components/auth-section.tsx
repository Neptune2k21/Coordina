import {
  CheckCircle,
  Clock,
  Command,
  Kanban,
  UsersThree,
} from "@phosphor-icons/react"
import { useState } from "react"

import { login, register } from "@/features/auth/auth-api"
import { useAuth } from "@/features/auth/auth-context"
import type { AuthFormValues, AuthMode } from "@/types/auth"
import { AuthForm } from "@/features/auth/components/auth-form"

const workspaceSignals = [
  "Plan launches with your team",
  "Track decisions beside the work",
  "See when the work will really be done",
] as const

const panelCopy = {
  login: {
    eyebrow: "Work already in motion",
    title: "Welcome back to Coordina",
    body: "Pick up your projects, launch dates and decisions exactly where your team left them.",
  },
  register: {
    eyebrow: "Plan with real dates",
    title: "Start with Coordina",
    body: "Organize your team's work and see when it will really be done.",
  },
} as const

const previewCards = [
  {
    title: "Website relaunch",
    meta: "12 cards",
    icon: Kanban,
  },
  {
    title: "Client launch",
    meta: "4 teammates",
    icon: UsersThree,
  },
  {
    title: "Review window",
    meta: "Today 14:30",
    icon: Clock,
  },
] as const

export function AuthSection() {
  const [mode, setMode] = useState<AuthMode>("login")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { notice, setSession } = useAuth()

  async function handleSubmit(values: AuthFormValues) {
    setIsSubmitting(true)

    try {
      const nextSession =
        mode === "register"
          ? await register(values)
          : await login({
              email: values.email,
              password: values.password,
            })

      setSession(nextSession)
      window.history.pushState({}, "", "/app")
      window.dispatchEvent(new PopStateEvent("popstate"))
      return nextSession
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section
      id="auth"
      className="min-h-svh bg-white text-zinc-950 dark:bg-zinc-950 dark:text-white"
    >
      <div className="grid min-h-svh lg:grid-cols-[1.08fr_0.92fr]">
        <div className="relative hidden overflow-hidden bg-zinc-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(20,184,166,0.22),transparent_30%),radial-gradient(circle_at_82%_12%,rgba(244,114,182,0.16),transparent_26%)]" />
          <div className="relative flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-md bg-white text-zinc-950 shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
              <Command className="size-5" weight="bold" />
            </span>
            <div>
              <p className="text-base leading-none font-semibold">Coordina</p>
              <p className="mt-1 text-xs font-medium text-white/55">
                Team workspace
              </p>
            </div>
          </div>

          <div className="relative max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.18em] text-teal-200 uppercase">
              {panelCopy[mode].eyebrow}
            </p>
            <h1 className="mt-5 max-w-xl text-6xl leading-[0.95] font-semibold tracking-normal">
              {panelCopy[mode].title}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-white/68">
              {panelCopy[mode].body}
            </p>
            <div className="mt-8 grid max-w-xl gap-3">
              {workspaceSignals.map((signal) => (
                <span
                  key={signal}
                  className="inline-flex items-center gap-2 text-sm font-medium text-white/78"
                >
                  <CheckCircle className="size-4 text-teal-200" weight="fill" />
                  {signal}
                </span>
              ))}
            </div>
          </div>

          <div className="relative grid gap-3">
            <div className="rounded-md border border-white/10 bg-white/[0.07] p-4 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-white/42 uppercase">
                    Today
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    Product launch room
                  </p>
                </div>
                <span className="rounded-md bg-teal-300 px-2.5 py-1 text-xs font-bold text-zinc-950">
                  76%
                </span>
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/10">
                <div className="h-full w-[76%] rounded-full bg-teal-300" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {previewCards.map((card) => {
                const Icon = card.icon

                return (
                  <div
                    key={card.title}
                    className="bg-white/0.05 rounded-md border border-white/10 p-4"
                  >
                    <Icon className="size-5 text-teal-200" />
                    <p className="mt-4 text-sm font-semibold">{card.title}</p>
                    <p className="mt-1 text-xs font-medium text-white/45">
                      {card.meta}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex min-h-svh flex-col px-5 py-6 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-md bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
              <Command className="size-5" weight="bold" />
            </span>
            <div>
              <p className="text-sm leading-none font-semibold">Coordina</p>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                Team workspace
              </p>
            </div>
          </div>

          <div className="max-w-430px mx-auto flex w-full flex-1 flex-col justify-center py-10">
            <div className="mb-8">
              <p className="text-sm font-medium text-muted-foreground">
                {mode === "login" ? "Sign in to continue" : "New to Coordina"}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-normal">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
            </div>
            {notice && mode === "login" ? (
              <p
                role="status"
                className="mt-6 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
              >
                {notice}
              </p>
            ) : null}
            <AuthForm
              key={mode}
              mode={mode}
              isSubmitting={isSubmitting}
              onSubmit={handleSubmit}
            />
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "login"
                ? "New to Coordina?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                className="font-semibold text-zinc-950 underline-offset-4 hover:underline dark:text-white"
                onClick={() =>
                  setMode((current) =>
                    current === "login" ? "register" : "login"
                  )
                }
              >
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
