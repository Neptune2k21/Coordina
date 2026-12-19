import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useShortcut } from "@/lib/shortcuts"

function Shortcut({ keys, onRun }: { keys: string; onRun: () => void }) {
  useShortcut(keys, onRun)
  return <input aria-label="Card title" />
}

afterEach(cleanup)

describe("useShortcut", () => {
  it("runs on its key and not while typing in a field", () => {
    const onRun = vi.fn()
    const { getByLabelText } = render(<Shortcut keys="c" onRun={onRun} />)

    fireEvent.keyDown(document.body, { key: "c" })
    fireEvent.keyDown(getByLabelText("Card title"), { key: "c" })

    expect(onRun).toHaveBeenCalledTimes(1)
  })

  it("ignores the key when a modifier is held", () => {
    const onRun = vi.fn()
    render(<Shortcut keys="c" onRun={onRun} />)

    fireEvent.keyDown(document.body, { key: "c", ctrlKey: true })

    expect(onRun).not.toHaveBeenCalled()
  })

  it("runs a modifier shortcut even from a field", () => {
    const onRun = vi.fn()
    const { getByLabelText } = render(<Shortcut keys="mod+k" onRun={onRun} />)

    fireEvent.keyDown(getByLabelText("Card title"), { key: "k", metaKey: true })

    expect(onRun).toHaveBeenCalledTimes(1)
  })

  it("runs a sequence typed in time, ignoring Shift between keys", () => {
    vi.useFakeTimers()
    const onRun = vi.fn()
    render(<Shortcut keys="g p" onRun={onRun} />)

    fireEvent.keyDown(document.body, { key: "g" })
    vi.advanceTimersByTime(100)
    fireEvent.keyDown(document.body, { key: "Shift" })
    vi.advanceTimersByTime(100)
    fireEvent.keyDown(document.body, { key: "p" })

    expect(onRun).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it("drops a sequence that took too long", () => {
    vi.useFakeTimers()
    const onRun = vi.fn()
    render(<Shortcut keys="g p" onRun={onRun} />)

    fireEvent.keyDown(document.body, { key: "g" })
    vi.advanceTimersByTime(1500)
    fireEvent.keyDown(document.body, { key: "p" })

    expect(onRun).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})
