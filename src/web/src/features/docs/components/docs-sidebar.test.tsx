import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DocsSidebar } from "@/features/docs/components/docs-sidebar"
import type { DocPageSummary } from "@/types/doc"

function page(
  id: string,
  parentId: string | null,
  kind: DocPageSummary["kind"] = "PAGE"
): DocPageSummary {
  return {
    id,
    parentId,
    kind,
    title: id,
    icon: null,
    cover: null,
    width: "READABLE",
    access: "PROJECT_EDIT",
    permission: "MANAGE",
    position: 0,
    createdById: "u",
    createdAt: "2027-02-19T09:00:00Z",
    updatedById: "u",
    updatedAt: "2027-02-19T09:00:00Z",
    trashedAt: null,
  }
}

const pages = [
  page("Specs", null, "FOLDER"),
  page("Checkout", "Specs"),
  page("Roadmap", null),
  page("Q2", "Roadmap"),
]

function renderSidebar(selectedId: string | null, onOpen = vi.fn()) {
  const actions = {
    selectedId,
    onOpen,
    onAddChild: vi.fn(),
    onRename: vi.fn(),
    onDuplicate: vi.fn(),
    onFavourite: vi.fn(),
    onShare: vi.fn(),
    onTrash: vi.fn(),
    onDrop: vi.fn(),
  }
  return render(
    <DocsSidebar
      search={null}
      isSearching={false}
      pages={pages}
      favouriteIds={[]}
      recentIds={[]}
      templates={[]}
      canCreate
      onCreate={vi.fn()}
      onOpenTrash={vi.fn()}
      actions={actions}
    />
  )
}

const tree = () => within(screen.getByRole("tree", { name: "Pages" }))
const row = (name: string) => tree().getByRole("button", { name })

describe("DocsSidebar", () => {
  afterEach(() => cleanup())

  it("opens and closes a folder on each click, without opening it as a page", () => {
    const onOpen = vi.fn()
    renderSidebar(null, onOpen)

    fireEvent.click(row("Specs"))
    expect(tree().getByText("Checkout")).toBeInTheDocument()

    fireEvent.click(row("Specs"))
    expect(tree().queryByText("Checkout")).not.toBeInTheDocument()
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("opens a page and shows its subpages; a second click hides them", () => {
    const onOpen = vi.fn()
    const { rerender } = renderSidebar(null, onOpen)

    fireEvent.click(row("Roadmap"))
    expect(onOpen).toHaveBeenCalledWith(pages[2])
    expect(tree().getByText("Q2")).toBeInTheDocument()

    rerender(
      <DocsSidebar
        search={null}
        isSearching={false}
        pages={pages}
        favouriteIds={[]}
        recentIds={[]}
        templates={[]}
        canCreate
        onCreate={vi.fn()}
        onOpenTrash={vi.fn()}
        actions={{
          selectedId: "Roadmap",
          onOpen,
          onAddChild: vi.fn(),
          onRename: vi.fn(),
          onDuplicate: vi.fn(),
          onFavourite: vi.fn(),
          onShare: vi.fn(),
          onTrash: vi.fn(),
          onDrop: vi.fn(),
        }}
      />
    )
    fireEvent.click(row("Roadmap"))
    expect(tree().queryByText("Q2")).not.toBeInTheDocument()
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})
