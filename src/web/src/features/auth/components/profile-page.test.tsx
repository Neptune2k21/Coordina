import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ProfilePage } from "@/features/auth/components/profile-page"

const auth = vi.hoisted(() => ({
  setUser: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock("@/features/auth/auth-context", () => ({
  useAuth: () => ({
    session: {
      accessToken: "token",
      expiresAt: "2026-12-13T10:00:00Z",
      user: { id: "ada", email: "ada@coordina.test", name: "Ada" },
    },
    setUser: auth.setUser,
    signOut: auth.signOut,
  }),
}))

function respond(status: number, body: unknown = {}) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status < 400,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal("fetch", fetchMock)

  return fetchMock
}

function sentRequest(fetchMock: ReturnType<typeof respond>) {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]

  return { url, init, body: JSON.parse(init.body as string) as unknown }
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function fillPasswords(current: string, next: string, confirm = next) {
  type("Current password", current)
  type("New password", next)
  type("Confirm new password", confirm)
}

describe("ProfilePage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it("saves the name and shows it across the app", async () => {
    const user = { id: "ada", email: "ada@coordina.test", name: "Ada L." }
    const fetchMock = respond(200, user)
    render(<ProfilePage />)

    type("Full name", " Ada L. ")
    fireEvent.click(screen.getByRole("button", { name: "Save name" }))

    expect(await screen.findByRole("status")).toHaveTextContent("Name saved.")
    const request = sentRequest(fetchMock)
    expect(request.url).toMatch(/\/auth\/me$/)
    expect(request.init.method).toBe("PATCH")
    expect(request.body).toEqual({ name: "Ada L." })
    expect(auth.setUser).toHaveBeenCalledWith(user)
  })

  it("keeps the save button off until the name changes", () => {
    render(<ProfilePage />)

    expect(screen.getByRole("button", { name: "Save name" })).toBeDisabled()
  })

  it("changes the password with the refresh cookie, then clears the form", async () => {
    const fetchMock = respond(204)
    render(<ProfilePage />)

    fillPasswords("Password123!", "NewPassword456!")
    fireEvent.click(screen.getByRole("button", { name: "Change password" }))

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Password changed. Other sessions are signed out."
    )
    const request = sentRequest(fetchMock)
    expect(request.url).toMatch(/\/auth\/me\/password$/)
    expect(request.init.credentials).toBe("include")
    expect(request.body).toEqual({
      currentPassword: "Password123!",
      newPassword: "NewPassword456!",
    })
    expect(screen.getByLabelText("Current password")).toHaveValue("")
  })

  it("shows a wrong current password on its field and stays signed in", async () => {
    respond(400, {
      title: "One or more validation errors occurred.",
      errors: { CurrentPassword: ["Current password is incorrect."] },
    })
    render(<ProfilePage />)

    fillPasswords("Wrong-password", "NewPassword456!")
    fireEvent.click(screen.getByRole("button", { name: "Change password" }))

    expect(
      await screen.findByText("Current password is incorrect.")
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Current password")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
    expect(auth.signOut).not.toHaveBeenCalled()
  })

  it("asks for the same new password twice before sending anything", async () => {
    const fetchMock = respond(204)
    render(<ProfilePage />)

    fillPasswords("Password123!", "NewPassword456!", "NewPassword789!")
    fireEvent.click(screen.getByRole("button", { name: "Change password" }))

    expect(
      await screen.findByText("Passwords do not match.")
    ).toBeInTheDocument()
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled())
  })
})
