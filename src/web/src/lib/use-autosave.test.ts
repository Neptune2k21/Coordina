import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useAutosave } from "@/lib/use-autosave"

describe("useAutosave", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("saves once the value stops changing", async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { rerender, result } = renderHook(
      ({ value }) => useAutosave(value, save, { delay: 500 }),
      { initialProps: { value: "Back up" } }
    )

    rerender({ value: "Back up Postgres" })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    rerender({ value: "Back up PostgreSQL" })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith("Back up PostgreSQL")
    expect(result.current.status).toBe("saved")
  })

  it("does not save the value it started with", () => {
    const save = vi.fn()
    renderHook(() => useAutosave("Back up", save))

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(save).not.toHaveBeenCalled()
  })

  it("reports an error and saves again on retry", async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(undefined)
    const { rerender, result } = renderHook(
      ({ value }) => useAutosave(value, save, { delay: 100 }),
      { initialProps: { value: 1 } }
    )

    rerender({ value: 2 })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(result.current.status).toBe("error")

    await act(async () => {
      await result.current.retry()
    })

    expect(save).toHaveBeenLastCalledWith(2)
    expect(result.current.status).toBe("saved")
  })

  it("saves at once on flush", async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { rerender, result } = renderHook(
      ({ value }) => useAutosave(value, save, { delay: 5000 }),
      { initialProps: { value: "a" } }
    )

    rerender({ value: "b" })
    await act(async () => {
      await result.current.flush()
    })

    expect(save).toHaveBeenCalledWith("b")
  })
})
