import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { WorkspaceCreateDialog } from "@/features/workspaces/components/workspace-create-dialog"
import { ApiError } from "@/lib/api"

const create = vi.hoisted(() => vi.fn())

vi.mock("@/features/workspaces/workspace-context", () => ({
  useWorkspaces: () => ({ create, isMutating: false }),
}))

describe("WorkspaceCreateDialog", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows the API's error on the name", async () => {
    create.mockRejectedValue(
      new ApiError("One or more validation errors occurred.", 400, {
        name: ["Workspace name must be at least 2 characters."],
      })
    )
    render(<WorkspaceCreateDialog open />)

    fireEvent.change(screen.getByLabelText("Workspace name"), {
      target: { value: "A" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Create workspace" }))

    expect(
      await screen.findByText("Workspace name must be at least 2 characters.")
    ).toBeTruthy()
  })
})
