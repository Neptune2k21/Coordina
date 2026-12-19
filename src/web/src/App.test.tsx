import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import App from "./App"

describe("App", () => {
  it("renders the landing page by default", async () => {
    render(<App />)

    // The landing is its own chunk, loaded after the auth check.
    expect(
      await screen.findByRole(
        "heading",
        { name: "See when the work will really be done." },
        { timeout: 5000 }
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Coordina home" })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole("link", { name: /Create account/ })[0]
    ).toHaveAttribute("href", "/signup")
  })
})
