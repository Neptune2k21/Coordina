import { useState } from "react"
import { Link } from "react-router"

import { Logo } from "@/components/brand/logo"
import { login, register } from "@/features/auth/auth-api"
import { useAuth } from "@/features/auth/auth-context"
import { AuthForm } from "@/features/auth/components/auth-form"
import { pendingInvite } from "@/lib/pending-invite"
import type { AuthFormValues, AuthMode } from "@/types/auth"

const copy = {
  login: {
    title: "Welcome back",
    body: "Sign in to see where your milestones stand.",
    switchPrompt: "New to Coordina?",
    switchLabel: "Create an account",
    switchTo: "/signup",
  },
  register: {
    title: "Create your account",
    body: "Then name your workspace and plan your first project.",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchTo: "/login",
  },
} as const

/** Sign in or sign up, one page each, on the ambient ground. */
export function AuthSection({ mode }: { mode: AuthMode }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { notice, setSession } = useAuth()
  const text = copy[mode]
  const [hasInvite] = useState(() => pendingInvite() !== null)

  async function handleSubmit(values: AuthFormValues) {
    setIsSubmitting(true)

    try {
      const nextSession =
        mode === "register"
          ? await register(values)
          : await login({ email: values.email, password: values.password })

      setSession(nextSession)
      return nextSession
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-svh place-items-center px-5 py-10 text-ink ambient">
      <div className="grid w-full max-w-[420px] animate-rise gap-7">
        <Link
          to="/"
          aria-label="Coordina home"
          className="justify-self-center rounded-sm outline-none focus-visible:shadow-(--focus-ring)"
        >
          <Logo size={32} />
        </Link>
        <section
          aria-labelledby="auth-title"
          className="grid gap-6 rounded-xl p-6 glass sm:p-8"
        >
          <header className="grid gap-1.5">
            <h1 id="auth-title" className="font-display text-title-1">
              {text.title}
            </h1>
            <p className="text-body text-ink-2">{text.body}</p>
          </header>
          {hasInvite ? (
            <p
              role="status"
              className="rounded-sm bg-moss-soft px-3 py-2 text-body text-moss"
            >
              {mode === "register"
                ? "Create your account and you join your team right after."
                : "Sign in and you join your team right after."}
            </p>
          ) : null}
          {notice && mode === "login" ? (
            <p
              role="status"
              className="rounded-sm bg-warn-soft px-3 py-2 text-body text-warn"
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
        </section>
        <p className="text-center text-body text-ink-2">
          {text.switchPrompt}{" "}
          <Link
            to={text.switchTo}
            className="rounded-sm font-semibold text-moss underline-offset-4 outline-none hover:underline focus-visible:shadow-(--focus-ring)"
          >
            {text.switchLabel}
          </Link>
        </p>
      </div>
    </main>
  )
}
