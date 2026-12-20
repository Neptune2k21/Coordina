import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { ProductFilm } from "@/features/board/components/product-film"

describe("ProductFilm", () => {
  afterEach(() => cleanup())

  it("lists its five chapters and opens on the first", () => {
    render(<ProductFilm />)

    const chapters = screen.getAllByRole("button", { name: /^0\d/ })
    expect(chapters.map((chapter) => chapter.textContent)).toEqual([
      "01Doubt",
      "02Write the work",
      "03Work moves",
      "04The call",
      "05It learns",
    ])
    expect(chapters[0]).toHaveAttribute("aria-current", "step")
  })

  it("jumps to a chapter and can be paused", () => {
    render(<ProductFilm />)

    fireEvent.click(screen.getByRole("button", { name: /The call/ }))
    expect(screen.getByRole("button", { name: /The call/ })).toHaveAttribute(
      "aria-current",
      "step"
    )

    fireEvent.click(screen.getByRole("button", { name: "Pause the film" }))
    expect(
      screen.getByRole("button", { name: "Play the film" })
    ).toBeInTheDocument()
  })

  it("tells the whole story to screen readers", () => {
    render(<ProductFilm />)

    expect(
      screen.getByText(/Coordina gives it 41%/, { selector: "figcaption" })
    ).toHaveTextContent("91%")
  })
})
