import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DocPageView } from "@/features/docs/components/doc-page-view"
import { noLinks } from "@/features/docs/model/project-links"
import type { DocPage, DocPageSummary } from "@/types/doc"

const summary: DocPageSummary = {
  id: "page-1",
  parentId: null,
  kind: "PAGE",
  title: "Launch",
  icon: null,
  cover: null,
  width: "READABLE",
  access: "PROJECT_EDIT",
  permission: "MANAGE",
  position: 0,
  createdById: "user-1",
  createdAt: "2027-02-19T09:00:00Z",
  updatedById: "user-1",
  updatedAt: "2027-02-19T09:00:00Z",
  trashedAt: null,
}

const api = vi.hoisted(() => ({
  getDocPage: vi.fn(),
  recordDocVisit: vi.fn(() => Promise.resolve()),
  updateDocPage: vi.fn(),
  saveDocContent: vi.fn(),
  listDocBacklinks: vi.fn(() => Promise.resolve([])),
}))

vi.mock("@/features/docs/api/docs-api", () => api)

const scope = { accessToken: "token", workspaceId: "w", projectId: "p" }

function renderPage(onDetailsSaved = vi.fn()) {
  return render(
    <DocPageView
      scope={scope}
      pageId={summary.id}
      pages={[summary]}
      links={noLinks}
      onRefreshLinks={vi.fn()}
      isFavourite={false}
      onOpen={vi.fn()}
      onOpenCard={vi.fn()}
      onFavourite={vi.fn()}
      onShare={vi.fn()}
      onDetailsSaved={onDetailsSaved}
    />
  )
}

describe("DocPageView", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("keeps one title while it is typed and saved", async () => {
    const page: DocPage = {
      page: summary,
      revision: 1,
      schemaVersion: 1,
      content: null,
    }
    api.getDocPage.mockResolvedValue(page)
    api.updateDocPage.mockImplementation(
      (_scope, _id, details: { title: string }) =>
        Promise.resolve({ ...summary, ...details })
    )
    const onDetailsSaved = vi.fn()
    renderPage(onDetailsSaved)

    const title = await screen.findByLabelText("Title")
    fireEvent.change(title, { target: { value: "Launch plan" } })
    await waitFor(() => expect(onDetailsSaved).toHaveBeenCalled(), {
      timeout: 2000,
    })

    expect(screen.getAllByLabelText("Title")).toHaveLength(1)
    expect(api.updateDocPage).toHaveBeenCalledWith(scope, "page-1", {
      title: "Launch plan",
    })
  })

  it("asks for a reload when the page was saved by a newer editor", async () => {
    api.getDocPage.mockResolvedValue({
      page: summary,
      revision: 1,
      schemaVersion: 99,
      content: null,
    })

    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent("newer version")
    expect(screen.getByLabelText("Title")).toHaveAttribute("readonly")
  })
})
