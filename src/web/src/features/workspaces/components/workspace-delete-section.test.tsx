import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { WorkspaceDeleteSection } from "@/features/workspaces/components/workspace-delete-section"
import { ApiError } from "@/lib/api"
import type { Workspace } from "@/types/workspace"

const remove = vi.hoisted(() => vi.fn())

vi.mock("@/features/workspaces/workspace-context", () => ({
  useWorkspaces: () => ({ isMutating: false, remove }),
}))

const workspace: Workspace = {
  id: "workspace",
  name: "Launch Team",
  role: "OWNER",
  createdAt: "2026-11-01T10:00:00Z",
}

function renderSection(onDeleted = vi.fn()) {
  render(<WorkspaceDeleteSection workspace={workspace} onDeleted={onDeleted} />)
  return onDeleted
}

function confirmWith(name: string) {
  fireEvent.change(screen.getByLabelText("Workspace name"), {
    target: { value: name },
  })
}

function deleteButton() {
  return screen.getByRole("button", { name: "Delete workspace" })
}

describe("WorkspaceDeleteSection", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each(["", "launch team", "Launch", "Launch Team "])(
    "stays locked while the confirmation is %j",
    (confirmation) => {
      renderSection()

      confirmWith(confirmation)

      expect(deleteButton()).toHaveProperty("disabled", true)
    }
  )

  it("deletes once the exact name is typed, then hands over", async () => {
    remove.mockResolvedValue(undefined)
    const onDeleted = renderSection()

    confirmWith("Launch Team")
    fireEvent.click(deleteButton())

    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
    expect(remove).toHaveBeenCalledWith("workspace")
  })

  it("shows why the API refused, and stays", async () => {
    remove.mockRejectedValue(
      new ApiError("Only workspace owners can delete a workspace.", 403)
    )
    const onDeleted = renderSection()

    confirmWith("Launch Team")
    fireEvent.click(deleteButton())

    expect(
      await screen.findByText("Only workspace owners can delete a workspace.")
    ).toBeTruthy()
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
