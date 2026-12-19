import type { ReactNode } from "react"
import { Navigate } from "react-router"

import { useAuth } from "@/features/auth"

export function SignedInOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  return session ? children : <Navigate to="/login" replace />
}

export function SignedOutOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  return session ? <Navigate to="/app" replace /> : children
}
