import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"

import { InviteLink, SignedInOnly, SignedOutOnly } from "@/app/route-guards"
import { pendingInvite } from "@/lib/pending-invite"

const auth = vi.hoisted(() => ({ session: null as object | null }))
vi.mock("@/features/auth", () => ({ useAuth: () => auth }))

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/login"
          element={
            <SignedOutOnly>
              <p>Sign-in form</p>
            </SignedOutOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <SignedOutOnly>
              <p>Sign-up form</p>
            </SignedOutOnly>
          }
        />
        <Route path="/join/:code" element={<InviteLink />} />
        <Route path="/app/join/:code" element={<p>Joining</p>} />
        <Route
          path="/app"
          element={
            <SignedInOnly>
              <p>Signed-in app</p>
            </SignedInOnly>
          }
        />
      </Routes>
    </MemoryRouter>
  )
}

describe("route guards", () => {
  afterEach(() => {
    cleanup()
    auth.session = null
    sessionStorage.clear()
  })

  it("sends a signed-out visitor from the app to sign-in", () => {
    renderAt("/app")

    expect(screen.getByText("Sign-in form")).toBeInTheDocument()
  })

  it("sends a signed-in user from sign-in to the app", () => {
    auth.session = { accessToken: "token" }
    renderAt("/login")

    expect(screen.getByText("Signed-in app")).toBeInTheDocument()
  })

  it("keeps an invite link for after sign-up, then joins with it", () => {
    renderAt("/join/ABC123")

    expect(screen.getByText("Sign-up form")).toBeInTheDocument()
    expect(pendingInvite()).toBe("ABC123")

    cleanup()
    auth.session = { accessToken: "token" }
    renderAt("/signup")

    expect(screen.getByText("Joining")).toBeInTheDocument()
  })

  it("joins at once from an invite link when signed in", () => {
    auth.session = { accessToken: "token" }
    renderAt("/join/XYZ")

    expect(screen.getByText("Joining")).toBeInTheDocument()
    expect(pendingInvite()).toBeNull()
  })
})
