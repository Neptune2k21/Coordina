import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { WorkspaceSettingsPage } from "@/features/workspaces/components/workspace-settings-page"

const workspace = vi.hoisted(() => ({ role: "OWNER" }))

vi.mock("@/features/workspaces/workspace-context", () => ({
  useWorkspaces: () => ({
    activeWorkspace: {
      id: "workspace",
      name: "Launch Team",
      role: workspace.role,
      createdAt: "2026-11-01T10:00:00Z",
    },
    isMutating: false,
  }),
}))

vi.mock("@/features/workspaces/components/workspace-invite-panel", () => ({
  WorkspaceInvitePanel: () => null,
}))
vi.mock("@/features/workspaces/components/workspace-members-panel", () => ({
  WorkspaceMembersPanel: () => null,
}))
vi.mock("@/features/workspaces/components/workspace-list", () => ({
  WorkspaceList: () => null,
}))
vi.mock("@/features/workspaces/components/workspace-join-form", () => ({
  WorkspaceJoinForm: () => null,
}))

function renderPage(role: "OWNER" | "MEMBER") {
  workspace.role = role
  render(<WorkspaceSettingsPage onWorkspaceDeleted={vi.fn()} />)
}

describe("WorkspaceSettingsPage", () => {
  afterEach(cleanup)

  it("lets an owner rename and delete the workspace", () => {
    renderPage("OWNER")

    expect(screen.getByRole("region", { name: "Name" })).toBeTruthy()
    expect(
      screen.getByRole("region", { name: "Delete workspace" })
    ).toBeTruthy()
  })

  it("shows a member neither action", () => {
    renderPage("MEMBER")

    expect(screen.queryByRole("region", { name: "Name" })).toBeNull()
    expect(
      screen.queryByRole("region", { name: "Delete workspace" })
    ).toBeNull()
  })
})
