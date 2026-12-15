import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { WorkspaceRenameSection } from "@/features/workspaces/components/workspace-rename-section"
import { ApiError } from "@/lib/api"
import type { Workspace } from "@/types/workspace"

const rename = vi.hoisted(() => vi.fn())

vi.mock("@/features/workspaces/workspace-context", () => ({
  useWorkspaces: () => ({ isMutating: false, rename }),
}))

const workspace: Workspace = {
  id: "workspace",
  name: "Launch Team",
  role: "OWNER",
  createdAt: "2026-11-01T10:00:00Z",
}

function renderSection() {
  render(<WorkspaceRenameSection workspace={workspace} />)
}

function type(name: string) {
  fireEvent.change(screen.getByLabelText("Workspace name"), {
    target: { value: name },
  })
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save name" }))
}

describe("WorkspaceRenameSection", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("saves the trimmed name and says so", async () => {
    rename.mockResolvedValue({ ...workspace, name: "Release Team" })
    renderSection()

    type("  Release Team ")
    save()

    expect(await screen.findByRole("status")).toHaveProperty(
      "textContent",
      "Workspace renamed."
    )
    expect(rename).toHaveBeenCalledWith("workspace", "Release Team")
  })

  it("keeps Save disabled until the name changes", () => {
    renderSection()

    const button = screen.getByRole("button", { name: "Save name" })
    expect(button).toHaveProperty("disabled", true)

    type(" Launch Team ")
    expect(button).toHaveProperty("disabled", true)

    type("Launch Crew")
    expect(button).toHaveProperty("disabled", false)
  })

  it.each([
    ["", "Workspace name is required."],
    [" A ", "Workspace name must be at least 2 characters."],
    ["a".repeat(81), "Workspace name must be 80 characters or fewer."],
  ])("rejects %j without calling the API", (name, message) => {
    renderSection()

    type(name)
    save()

    expect(screen.getByText(message)).toBeTruthy()
    expect(rename).not.toHaveBeenCalled()
  })

  it("shows the API's field error", async () => {
    rename.mockRejectedValue(
      new ApiError("One or more validation errors occurred.", 400, {
        name: ["Workspace name is required."],
      })
    )
    renderSection()

    type("Release Team")
    save()

    await waitFor(() =>
      expect(screen.getByText("Workspace name is required.")).toBeTruthy()
    )
    expect(screen.queryByRole("status")).toBeNull()
  })
})
