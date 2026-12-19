import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import * as projectApi from "@/features/projects/project-api"
import { useProjects } from "@/features/projects/use-projects"
import * as toastModule from "@/lib/toast"
import type { Project } from "@/types/project"

vi.mock("@/features/projects/project-api")
vi.mock("@/features/auth", () => ({
  useAuth: () => ({ session: { accessToken: "token", user: { id: "me" } } }),
}))
vi.mock("@/features/workspaces", () => ({
  useWorkspaces: () => ({
    activeWorkspace: { id: "workspace", role: "OWNER" },
    activeWorkspaceId: "workspace",
  }),
}))

const project = { id: "project", name: "Website relaunch" } as Project

describe("useProjects", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.resetAllMocks()
  })

  it("archives at once and offers an undo that restores the project", async () => {
    vi.mocked(projectApi.listProjects).mockResolvedValue([project])
    vi.mocked(projectApi.archiveProject).mockResolvedValue(undefined)
    vi.mocked(projectApi.restoreProject).mockResolvedValue(undefined as never)
    const toast = vi.spyOn(toastModule, "toast")
    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.projects).toHaveLength(1))

    await act(() => result.current.handleLifecycle(project, "archive"))

    expect(projectApi.archiveProject).toHaveBeenCalledWith(
      "token",
      "workspace",
      "project"
    )
    expect(result.current.confirmAction).toBeNull()
    const shown = toast.mock.calls[0][0]
    expect(shown.message).toBe("Website relaunch archived")

    await act(async () => {
      await shown.undo?.()
    })

    expect(projectApi.restoreProject).toHaveBeenCalledWith(
      "token",
      "workspace",
      "project"
    )
  })
})
