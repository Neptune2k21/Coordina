import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CopyCardLink } from "@/features/board/components/copy-card-link"
import { makeCard } from "@/features/board/model/board-test-fixtures"
import { toast } from "@/lib/toast"

vi.mock("@/lib/toast", () => ({ toast: vi.fn() }))

function copyWith(writeText: () => Promise<void>) {
  const write = vi.fn(writeText)
  vi.stubGlobal("navigator", { clipboard: { writeText: write } })
  render(
    <CopyCardLink
      card={makeCard({ id: "c", identifier: "WEB-12" })}
      projectId="web"
    />
  )
  fireEvent.click(
    screen.getByRole("button", { name: "Copy the link to WEB-12" })
  )
  return write
}

describe("CopyCardLink", () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("copies a link that opens the card, and says so", async () => {
    const write = copyWith(() => Promise.resolve())

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Link copied")
    )
    expect(write).toHaveBeenCalledWith(
      `${window.location.origin}/app/projects/web?card=c`
    )
  })

  it("says when the browser refuses", async () => {
    copyWith(() => Promise.reject(new Error("denied")))

    await waitFor(() => expect(toast).toHaveBeenCalled())
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })
})
