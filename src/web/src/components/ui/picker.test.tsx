import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { Picker, type PickerOption } from "@/components/ui/picker"

const few: Array<PickerOption<string>> = ["Ada", "Sam", "Zoe"].map((name) => ({
  value: name,
  label: name,
}))

function open(options = few) {
  const onPick = vi.fn()
  const onPoint = vi.fn()
  render(
    <Picker
      label="Owner"
      value="Sam"
      options={options}
      onPick={onPick}
      onPoint={onPoint}
    >
      <button type="button">Sam</button>
    </Picker>
  )
  fireEvent.click(screen.getByRole("button", { name: "Sam" }))
  return { onPick, onPoint }
}

const current = () =>
  screen
    .getAllByRole("option")
    .find((option) => option.getAttribute("aria-selected") === "true")
    ?.textContent

describe("Picker", () => {
  afterEach(cleanup)

  it("starts on the current choice and is worked with the keyboard", () => {
    const { onPick, onPoint } = open()
    const list = screen.getByRole("listbox", { name: "Owner" })
    expect(current()).toBe("Sam")

    fireEvent.keyDown(list, { key: "ArrowDown" })
    expect(onPoint).toHaveBeenLastCalledWith("Zoe")
    fireEvent.keyDown(list, { key: "ArrowDown" })
    fireEvent.keyDown(list, { key: "Enter" })

    expect(onPick).toHaveBeenCalledWith("Ada")
    expect(screen.queryByRole("listbox")).toBeNull()
  })

  it("stops showing what an option would do once closed without choosing", () => {
    const { onPick, onPoint } = open()
    fireEvent.mouseMove(screen.getByRole("option", { name: "Ada" }))
    expect(onPoint).toHaveBeenLastCalledWith("Ada")

    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" })

    expect(onPoint).toHaveBeenLastCalledWith(undefined)
    expect(onPick).not.toHaveBeenCalled()
  })

  it("lets a long list be searched", () => {
    const { onPick } = open(
      ["Ada", "Ben", "Cy", "Dee", "Eli", "Fay", "Gus", "Sam"].map((name) => ({
        value: name,
        label: name,
      }))
    )
    const search = screen.getByRole("combobox", { name: "Search: Owner" })
    fireEvent.change(search, { target: { value: "gu" } })
    expect(screen.getAllByRole("option")).toHaveLength(1)

    fireEvent.keyDown(search, { key: "Enter" })
    expect(onPick).toHaveBeenCalledWith("Gus")
  })
})
