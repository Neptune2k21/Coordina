import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ProjectCreateSheet } from "@/features/projects/components/project-create-sheet"
import { longDate, todayDateKey } from "@/lib/dates"
import type { Project } from "@/types/project"

const created = { id: "project", name: "Website relaunch" } as Project

// Next month, so it is never a day already gone.
const today = new Date()
const shipOn = todayDateKey(
  new Date(today.getFullYear(), today.getMonth() + 1, 14)
)

function renderSheet() {
  const onCreate = vi.fn().mockResolvedValue(created)
  const onCreated = vi.fn()
  render(
    <ProjectCreateSheet
      open
      onOpenChange={vi.fn()}
      isCreating={false}
      onCreate={onCreate}
      onCreated={onCreated}
    />
  )
  return { onCreate, onCreated }
}

describe("ProjectCreateSheet", () => {
  afterEach(cleanup)

  it("needs a name before it creates", () => {
    renderSheet()

    expect(
      screen.getByRole("button", { name: "Create project" })
    ).toBeDisabled()
  })

  it("creates with the name, the date and the chosen lists, then opens it", async () => {
    const { onCreate, onCreated } = renderSheet()

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: " Website relaunch " },
    })
    fireEvent.click(screen.getByRole("button", { name: /When must it ship/ }))
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    fireEvent.click(screen.getByRole("button", { name: longDate(shipOn) }))
    fireEvent.click(screen.getByRole("radio", { name: "Design" }))
    fireEvent.click(screen.getByRole("button", { name: "Create project" }))

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created))
    expect(onCreate).toHaveBeenCalledWith({
      name: "Website relaunch",
      targetDate: shipOn,
      lists: ["Ideas", "Sketching", "In review", "Approved"],
    })
  })

  it("creates without a milestone when no date is given", async () => {
    const { onCreate } = renderSheet()

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Support desk" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Create project" }))

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({ targetDate: null })
      )
    )
  })
})
