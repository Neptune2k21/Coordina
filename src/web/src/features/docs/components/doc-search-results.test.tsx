import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DocSearchField } from "@/features/docs/components/doc-search-field"
import { DocSearchResults } from "@/features/docs/components/doc-search-results"
import { useDocSearch } from "@/features/docs/hooks/use-doc-search"
import type { DocSearchHit } from "@/types/doc"

const { searchDocs } = vi.hoisted(() => ({
  searchDocs:
    vi.fn<(scope: unknown, query: string) => Promise<DocSearchHit[]>>(),
}))
vi.mock("@/features/docs/api/docs-api", () => ({ searchDocs }))

const scope = { accessToken: "token", workspaceId: "team", projectId: "web" }

function hit(title: string, ...excerpt: string[]) {
  return {
    page: { id: title, title, icon: null, kind: "PAGE" },
    path: ["Specs"],
    excerpt: excerpt.map((text, at) => ({ text, isMatch: at % 2 === 1 })),
  } as unknown as DocSearchHit
}

const onOpen = vi.fn<(hit: DocSearchHit) => void>()

function Search() {
  const [query, setQuery] = useState("")
  const search = useDocSearch(scope, query, onOpen)
  return (
    <>
      <DocSearchField
        query={query}
        onQuery={setQuery}
        cursor={search.cursor}
        resultsId="found"
        pointedId={undefined}
      />
      {query ? (
        <DocSearchResults
          id="found"
          query={query}
          search={search}
          optionId={(index) => `found-${index}`}
          onOpen={onOpen}
        />
      ) : null}
    </>
  )
}

const field = () => screen.getByRole("combobox", { name: "Search pages" })
const type = (value: string) => fireEvent.change(field(), { target: { value } })
const summary = () => screen.getByRole("status").textContent

describe("the search in the pages", () => {
  beforeEach(() => {
    searchDocs.mockResolvedValue([
      hit("Refund policy", "We ", "refund", " within five days."),
      hit("Checkout", "Then ", "refunds", " go back."),
    ])
    render(<Search />)
  })
  afterEach(() => {
    cleanup()
    searchDocs.mockReset()
    onOpen.mockReset()
  })

  it("shows the words found in each page, and opens the one pointed at", async () => {
    type("refund")
    const second = await screen.findByRole("option", { name: /Checkout/ })
    expect(second.querySelector("mark")?.textContent).toBe("refunds")
    expect(summary()).toBe("2 pages")

    fireEvent.keyDown(field(), { key: "ArrowDown" })
    fireEvent.keyDown(field(), { key: "Enter" })
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ path: ["Specs"] })
    )
    expect(onOpen.mock.calls[0][0].page.title).toBe("Checkout")
  })

  it("opens the first page when Enter comes before the answer", async () => {
    type("refund")
    fireEvent.keyDown(field(), { key: "Enter" })
    expect(onOpen).not.toHaveBeenCalled()

    await waitFor(() => expect(onOpen).toHaveBeenCalledOnce())
    expect(onOpen.mock.calls[0][0].page.title).toBe("Refund policy")
  })

  it("says when titles are only close, when nothing is found and when it failed", async () => {
    searchDocs.mockResolvedValue([hit("Refund policy")])
    type("refnud")
    await waitFor(() => expect(summary()).toContain("These titles are close"))

    searchDocs.mockResolvedValue([])
    type("tax")
    expect(await screen.findByText("No page says that")).toBeInTheDocument()

    searchDocs.mockRejectedValue(new Error("offline"))
    type("taxes")
    expect(await screen.findByText(/did not work/)).toBeInTheDocument()
  })

  it("ends with Escape or the clear button", async () => {
    type("refund")
    await screen.findByRole("option", { name: /Checkout/ })
    fireEvent.keyDown(field(), { key: "Escape" })
    expect(field()).toHaveValue("")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()

    type("refund")
    fireEvent.click(screen.getByRole("button", { name: "Clear the search" }))
    expect(field()).toHaveValue("")
    expect(field()).toHaveFocus()
  })
})
