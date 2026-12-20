import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AuthProvider } from "@/features/auth/auth-context"
import { AuthSection } from "@/features/auth/components/auth-section"

describe("AuthSection", () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it("signs in on its own page", () => {
    renderAuthSection("login")

    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument()
  })

  it("signs up on its own page, with the password rule in view", () => {
    renderAuthSection("register")

    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Full name")).toBeInTheDocument()
    expect(screen.getByText("At least 8 characters.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /create account/i })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login"
    )
  })

  it("shows client validation errors", async () => {
    renderAuthSection("login")

    fireEvent.click(
      screen.getByRole("button", { name: /sign in to coordina/i })
    )

    expect(await screen.findByText("Enter a valid email.")).toBeInTheDocument()
    expect(
      await screen.findByText("Password must be at least 8 characters.")
    ).toBeInTheDocument()
  })
})

function renderAuthSection(mode: "login" | "register") {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AuthSection mode={mode} />
      </AuthProvider>
    </MemoryRouter>
  )
}
