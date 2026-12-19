import { afterEach, describe, expect, it, vi } from "vitest"

import { startProjectBoard } from "@/features/board/api/start-project-board"
import { apiRequest } from "@/lib/api"
import type * as Api from "@/lib/api"

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof Api>()),
  apiRequest: vi.fn(),
}))

const board = (cards: Array<{ id: string; title: string }>) => ({
  id: "board",
  lists: [{ id: "todo", cards }],
})

describe("startProjectBoard", () => {
  afterEach(() => vi.resetAllMocks())

  it("creates only the lists without a date", async () => {
    vi.mocked(apiRequest).mockResolvedValueOnce(board([]))

    await startProjectBoard("token", "workspace", "project", {
      name: "Support desk",
      listTitles: ["New", "Solved"],
    })

    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(
      JSON.parse(vi.mocked(apiRequest).mock.calls[0][1]!.body as string)
    ).toEqual({
      name: "Support desk",
      template: "CUSTOM",
      customListTitles: ["New", "Solved"],
    })
  })

  it("adds the milestone card to the first list and sets its target date", async () => {
    vi.mocked(apiRequest)
      .mockResolvedValueOnce(board([]))
      .mockResolvedValueOnce(
        board([{ id: "card", title: "Ship Website relaunch" }])
      )
      .mockResolvedValueOnce(
        board([{ id: "card", title: "Ship Website relaunch" }])
      )

    await startProjectBoard("token", "workspace", "project", {
      name: "Website relaunch",
      listTitles: ["To do", "Done"],
      milestone: { title: "Ship Website relaunch", targetDate: "2027-03-14" },
    })

    const [, create, update] = vi.mocked(apiRequest).mock.calls
    expect(create[0]).toBe(
      "/workspaces/workspace/projects/project/boards/board/lists/todo/cards"
    )
    expect(update[0]).toBe(
      "/workspaces/workspace/projects/project/boards/board/cards/card"
    )
    expect(JSON.parse(update[1]!.body as string)).toMatchObject({
      milestoneDate: "2027-03-14",
    })
  })
})
