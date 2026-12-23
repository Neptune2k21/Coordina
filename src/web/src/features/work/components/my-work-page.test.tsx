import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"

import { MyWorkPage } from "@/features/work/components/my-work-page"
import * as workApi from "@/features/work/work-api"
import { ApiError } from "@/lib/api"
import type { MyWork, MyWorkItem, MyWorkMilestone } from "@/types/work"

vi.mock("@/features/work/work-api")
vi.mock("@/features/projects", () => ({ ProjectDot: () => null }))
vi.mock("@/features/auth", () => ({
  useAuth: () => ({ session: { accessToken: "token" }, signOut: vi.fn() }),
}))
vi.mock("@/features/workspaces", () => ({
  useWorkspaces: () => ({
    activeWorkspace: { name: "Team" },
    activeWorkspaceId: "workspace",
  }),
}))

function item(title: string, overrides: Partial<MyWorkItem> = {}): MyWorkItem {
  return {
    project: {
      id: "project",
      name: "Launch",
      key: "LCH",
      icon: null,
      color: null,
    },
    boardId: "board",
    dueDate: null,
    isUnassigned: false,
    plan: {
      card: {
        id: `card-${title}`,
        listId: "list",
        identifier: "LCH-1",
        title,
        isCompleted: false,
        dependencyCount: 0,
        dependentCount: 0,
        dependencyDepth: 0,
        dependentDepth: 0,
        transitiveDependentCount: 0,
        isCriticalPath: false,
      },
      score: 10,
      isActionable: true,
      blockerCount: 0,
      size: null,
      fitsMaxSize: true,
      isAssignedToMe: true,
      isContextMatch: false,
      isInProgress: false,
      isShortestAlternative: false,
      reasons: ["Ready now"],
    },
    ...overrides,
  }
}

function milestone(title: string): MyWorkMilestone {
  return {
    project: {
      id: "project",
      name: "Launch",
      key: "LCH",
      icon: null,
      color: null,
    },
    boardId: "board",
    milestone: {
      cardId: `card-${title}`,
      title,
      targetDate: "2027-02-01",
      status: "AT_RISK",
      forecastDate: "2027-02-04",
      commitDate: "2027-02-12",
      bestCaseDate: "2027-01-25",
      worstCaseDate: "2027-02-20",
      unlimitedTeamDate: "2027-01-30",
      onTime: 0.42,
      slipDays: 3,
      openCardCount: 6,
      unsizedCardCount: 0,
      drivers: [],
    },
  }
}

function renderPage(
  props: Partial<React.ComponentProps<typeof MyWorkPage>> = {}
) {
  return render(
    <MemoryRouter>
      <MyWorkPage onOpenCard={vi.fn()} onOpenMilestone={vi.fn()} {...props} />
    </MemoryRouter>
  )
}

function work(overrides: Partial<MyWork> = {}): MyWork {
  return {
    workspaceId: "workspace",
    milestones: [],
    now: [],
    next: [],
    nextTotal: 0,
    blocked: [],
    ...overrides,
  }
}

describe("MyWorkPage", () => {
  afterEach(() => {
    cleanup()
    vi.resetAllMocks()
  })

  it("keeps my cards apart from the ones nobody owns", async () => {
    vi.mocked(workApi.getMyWork).mockResolvedValue(
      work({
        now: [item("Doing it")],
        next: [item("Ship API"), item("Anyone", { isUnassigned: true })],
        nextTotal: 5,
        blocked: [item("Waiting")],
      })
    )
    renderPage()

    const next = await screen.findByRole("region", { name: "Next" })
    expect(within(next).getByText("Ship API")).toBeInTheDocument()
    expect(within(next).queryByText("Anyone")).not.toBeInTheDocument()
    expect(
      within(next).getByText("3 more ready across your projects.")
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole("region", { name: "Up for grabs" })).getByText(
        "Anyone"
      )
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole("region", { name: "Now" })).getByText("Doing it")
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole("region", { name: "Blocked" })).getByText(
        "Waiting"
      )
    ).toBeInTheDocument()
    expect(within(next).getByText(/Ready now/)).toBeInTheDocument()
    expect(workApi.getMyWork).toHaveBeenCalledWith("token", "workspace")
  })

  it("puts the milestones first and opens their forecast", async () => {
    vi.mocked(workApi.getMyWork).mockResolvedValue(
      work({
        milestones: [milestone("Public beta")],
        next: [item("Ship API")],
        nextTotal: 1,
      })
    )
    const onOpenMilestone = vi.fn()
    renderPage({ onOpenMilestone })

    const milestones = await screen.findByRole("region", { name: "Milestones" })
    expect(within(milestones).getByText("42%")).toBeInTheDocument()
    expect(within(milestones).getByText("At risk")).toBeInTheDocument()
    fireEvent.click(
      within(milestones).getByRole("button", { name: /Public beta/ })
    )

    expect(onOpenMilestone).toHaveBeenCalledWith("project", "card-Public beta")
  })

  it("opens the card a user picks", async () => {
    vi.mocked(workApi.getMyWork).mockResolvedValue(
      work({ next: [item("Ship API")], nextTotal: 1 })
    )
    const onOpenCard = vi.fn()
    renderPage({ onOpenCard })

    fireEvent.click(await screen.findByRole("button", { name: /Ship API/ }))

    expect(onOpenCard).toHaveBeenCalledWith("project", "card-Ship API")
  })

  it("hides empty sections and starts a project when there is nothing", async () => {
    vi.mocked(workApi.getMyWork).mockResolvedValue(work())
    renderPage()

    expect(await screen.findByText("Nothing on your plate")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /New project/ })).toHaveAttribute(
      "href",
      "/app/projects?new=1"
    )
    expect(
      screen.queryByRole("region", { name: "Now" })
    ).not.toBeInTheDocument()
  })

  it("shows why the work could not be loaded", async () => {
    vi.mocked(workApi.getMyWork).mockRejectedValue(
      new ApiError("Workspace not found.", 404)
    )
    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Workspace not found."
    )
  })
})
