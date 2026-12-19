import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { Toaster } from "@/components/ui/toaster"
import { dismissToast, toast } from "@/lib/toast"

describe("Toaster", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    render(<Toaster />)
  })

  afterEach(() => {
    act(() => dismissToast())
    cleanup()
    vi.useRealTimers()
  })

  it("shows one toast at a time, the latest", () => {
    act(() => {
      toast({ message: "Website relaunch archived" })
      toast({ message: "Card deleted" })
    })

    expect(screen.queryByText("Website relaunch archived")).toBeNull()
    expect(screen.getByText("Card deleted")).toBeInTheDocument()
  })

  it("leaves on its own after a few seconds", () => {
    act(() => {
      toast({ message: "Filters cleared" })
    })
    act(() => {
      vi.advanceTimersByTime(4000)
    })

    expect(screen.queryByText("Filters cleared")).toBeNull()
  })

  it("runs undo once and leaves", async () => {
    const undo = vi.fn()
    act(() => {
      toast({ message: "Website relaunch archived", undo })
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Undo" }))
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText("Website relaunch archived")).toBeNull()
  })

  it("says so when undo fails", async () => {
    act(() => {
      toast({
        message: "Website relaunch archived",
        undo: () => Promise.reject(new Error("offline")),
      })
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Undo" }))
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(screen.getByText(/Could not undo/)).toBeInTheDocument()
  })
})
