import type { ReactNode } from "react"
import { Navigate, useParams } from "react-router"

import { useAuth } from "@/features/auth"
import { joinPath, pendingInvite, rememberInvite } from "@/lib/pending-invite"

export function SignedInOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  return session ? children : <Navigate to="/login" replace />
}

export function SignedOutOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const invite = pendingInvite()

  return session ? (
    <Navigate to={invite ? joinPath(invite) : "/app"} replace />
  ) : (
    children
  )
}

/** An invite link: joins at once when signed in, after signing up otherwise. */
export function InviteLink() {
  const { session } = useAuth()
  const { code = "" } = useParams()

  if (session) {
    return <Navigate to={joinPath(code)} replace />
  }

  rememberInvite(code)
  return <Navigate to="/signup" replace />
}
