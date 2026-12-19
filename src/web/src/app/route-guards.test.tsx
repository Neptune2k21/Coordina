import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SignedInOnly, SignedOutOnly } from "@/app/route-guards"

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
})
