import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AuthProvider } from "@/features/auth/auth-context"
import { AuthSection } from "@/features/auth/components/auth-section"

describe("AuthSection", () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it("renders the login form by default", () => {
    renderAuthSection()

    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument()
  })

  it("shows client validation errors", async () => {
    renderAuthSection()

    fireEvent.click(
      screen.getByRole("button", { name: /sign in to coordina/i })
    )

    expect(await screen.findByText("Enter a valid email.")).toBeInTheDocument()
    expect(
      await screen.findByText("Password must be at least 8 characters.")
    ).toBeInTheDocument()
  })
})

function renderAuthSection() {
  return render(
    <AuthProvider>
      <AuthSection />
    </AuthProvider>
  )
}
