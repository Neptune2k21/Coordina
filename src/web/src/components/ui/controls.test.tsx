import { useState } from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { Avatar, AvatarStack } from "@/components/ui/avatar"
import { initialsOf, toneFor } from "@/components/ui/avatar-tone"
import { Button, IconButton } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Switch } from "@/components/ui/switch"
import { Tabs } from "@/components/ui/tabs"

afterEach(cleanup)

describe("Button", () => {
  it("keeps its label, disables itself and reports busy while loading", () => {
    render(<Button loading>Simulating</Button>)
    const button = screen.getByRole("button", { name: "Simulating" })

    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("aria-busy", "true")
  })

  it("names an icon button by its label", () => {
    render(<IconButton label="Search" icon={<svg />} />)

    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "title",
      "Search"
    )
  })
})

function Toggle({ kind }: { kind: "checkbox" | "switch" }) {
  const [on, setOn] = useState(false)
  return kind === "checkbox" ? (
    <Checkbox
      checked={on}
      onCheckedChange={setOn}
      label="Write the migration"
    />
  ) : (
    <Switch
      checked={on}
      onCheckedChange={setOn}
      aria-label="Learn from past durations"
    />
  )
}

describe.each(["checkbox", "switch"] as const)("%s", (kind) => {
  it("toggles on click", () => {
    render(<Toggle kind={kind} />)
    const control = screen.getByRole(kind)

    expect(control).toHaveAttribute("aria-checked", "false")
    fireEvent.click(control)
    expect(control).toHaveAttribute("aria-checked", "true")
    fireEvent.click(control)
    expect(control).toHaveAttribute("aria-checked", "false")
  })
})

const views = [
  { value: "board", label: "Board" },
  { value: "list", label: "List" },
  { value: "timeline", label: "Timeline" },
] as const

function Views() {
  const [value, setValue] = useState<(typeof views)[number]["value"]>("board")
  return (
    <SegmentedControl
      aria-label="View"
      options={views}
      value={value}
      onValueChange={setValue}
    />
  )
}

describe("SegmentedControl", () => {
  it("is one tab stop and moves the choice and focus with the arrows", () => {
    render(<Views />)
    const [board, list, timeline] = screen.getAllByRole("radio")

    expect(board).toHaveAttribute("aria-checked", "true")
    expect(board.tabIndex).toBe(0)
    expect(list.tabIndex).toBe(-1)

    fireEvent.keyDown(board, { key: "ArrowRight" })
    expect(list).toHaveAttribute("aria-checked", "true")
    expect(list).toHaveFocus()

    fireEvent.keyDown(list, { key: "ArrowLeft" })
    fireEvent.keyDown(board, { key: "ArrowLeft" })
    expect(timeline).toHaveAttribute("aria-checked", "true")
  })
})

function Filters() {
  const [value, setValue] = useState("all")
  return (
    <Tabs
      aria-label="Board focus"
      value={value}
      onValueChange={setValue}
      tabs={[
        { value: "all", label: "All cards", count: 29 },
        { value: "mine", label: "Mine", count: 6 },
      ]}
    />
  )
}

describe("Tabs", () => {
  it("selects with a click and with the arrows", () => {
    render(<Filters />)
    const mine = screen.getByRole("tab", { name: /Mine/ })

    fireEvent.click(mine)
    expect(mine).toHaveAttribute("aria-selected", "true")

    fireEvent.keyDown(mine, { key: "ArrowRight" })
    expect(screen.getByRole("tab", { name: /All cards/ })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })
})

describe("Avatar", () => {
  it("shows initials, names the person and keeps a stable tone", () => {
    render(<Avatar name="Ada Morel" />)

    expect(screen.getByRole("img", { name: "Ada Morel" })).toHaveTextContent(
      "AM"
    )
    expect(initialsOf("ada@coordina.dev")).toBe("AC")
    expect(toneFor("Ada Morel")).toBe(toneFor("Ada Morel"))
  })

  it("stacks at most max people and counts the rest", () => {
    render(
      <AvatarStack
        max={2}
        people={[
          { name: "Ada Morel" },
          { name: "Teo Kader" },
          { name: "Jun Ruiz" },
        ]}
      />
    )

    expect(screen.getAllByRole("img")).toHaveLength(2)
    expect(screen.getByLabelText("1 more")).toHaveTextContent("+1")
  })
})

describe("controlled callbacks", () => {
  it("reports the next value instead of toggling on its own", () => {
    const onCheckedChange = vi.fn()
    render(
      <Checkbox checked onCheckedChange={onCheckedChange} aria-label="Done" />
    )

    fireEvent.click(screen.getByRole("checkbox"))

    expect(onCheckedChange).toHaveBeenCalledWith(false)
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true")
  })
})
