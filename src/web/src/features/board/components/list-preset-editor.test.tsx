import { useState } from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { ListPresetEditor } from "@/features/board/components/list-preset-editor"
import { presetLists } from "@/features/board/model/list-presets"

function Editor() {
  const [lists, setLists] = useState(() => presetLists("simple"))
  return (
    <>
      <ListPresetEditor lists={lists} onListsChange={setLists} />
      <output>{lists.join("|")}</output>
    </>
  )
}

describe("ListPresetEditor", () => {
  afterEach(cleanup)

  it("fills the lists from a preset", () => {
    render(<Editor />)

    fireEvent.click(screen.getByRole("radio", { name: "Support" }))

    expect(screen.getByRole("status")).toHaveTextContent(
      "New|Investigating|Waiting on customer|Solved"
    )
  })

  it("leaves the presets once a list is renamed, added or removed", () => {
    render(<Editor />)

    fireEvent.change(screen.getByLabelText("List 2"), {
      target: { value: "In progress" },
    })
    expect(screen.getByRole("radio", { name: "Simple" })).toHaveAttribute(
      "aria-checked",
      "false"
    )

    fireEvent.click(screen.getByRole("button", { name: "Add a list" }))
    fireEvent.click(screen.getByRole("button", { name: "Remove To do" }))

    expect(screen.getByRole("status")).toHaveTextContent("In progress|Done|")
  })
})
