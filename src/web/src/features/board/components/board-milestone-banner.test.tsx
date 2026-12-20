import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { BoardMilestoneBanner } from "@/features/board/components/board-milestone-banner"
import type { BoardLearning, BoardMilestone } from "@/types/task"

const late: BoardMilestone = {
  cardId: "launch",
  title: "Launch v1",
  targetDate: "2027-03-12",
  status: "LATE",
  forecastDate: "2027-03-18",
  commitDate: "2027-03-24",
  bestCaseDate: "2027-03-10",
  worstCaseDate: "2027-03-31",
  unlimitedTeamDate: "2027-03-09",
  onTime: 0.35,
  slipDays: 6,
  openCardCount: 12,
  unsizedCardCount: 7,
  drivers: [
    {
      cardId: "payment",
      title: "Payment API",
      criticality: 0.9,
      sensitivity: 0.8,
    },
    {
      cardId: "onboarding",
      title: "Onboarding",
      criticality: 0.4,
      sensitivity: 0.3,
    },
  ],
}

const shipped: BoardMilestone = {
  ...late,
  cardId: "beta",
  title: "Beta",
  status: "COMPLETED",
  forecastDate: null,
  commitDate: null,
  slipDays: null,
  unsizedCardCount: 0,
  drivers: [],
}

const learning: BoardLearning = {
  team: { name: null, low: 0.7, median: 1.3, high: 2.2, cardCount: 48 },
  sizes: [{ name: "M", low: 0.9, median: 1.6, high: 2.4, cardCount: 20 }],
  labels: [{ name: "backend", low: 1, median: 1.6, high: 2.5, cardCount: 32 }],
  newCardsPerCompletedCard: 0.2,
  cards: null,
  milestones: null,
}

describe("milestone banner", () => {
  afterEach(() => cleanup())

  it("sums a milestone up on one line and opens its forecast", () => {
    render(<BoardMilestoneBanner milestones={[late]} onSelectCard={vi.fn()} />)

    expect(screen.getByText("Launch v1")).toBeTruthy()
    expect(screen.getByText("Late")).toBeTruthy()
    expect(screen.getByText(/safe bet/)).toBeTruthy()
    expect(
      screen.getByText("7 cards have no size, low confidence")
    ).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", { name: "Open the forecast of Launch v1" })
    )

    const sheet = screen.getByRole("dialog", { name: "Launch v1" })
    expect(sheet.textContent).toContain("6 days late")
    expect(sheet.textContent).toContain("What drives the date")
  })

  it("opens a driver's card from the forecast", () => {
    const onSelectCard = vi.fn()
    render(
      <BoardMilestoneBanner milestones={[late]} onSelectCard={onSelectCard} />
    )

    fireEvent.click(screen.getByRole("button", { name: "Launch v1" }))
    fireEvent.click(screen.getByRole("button", { name: /^Payment API/ }))

    expect(onSelectCard).toHaveBeenCalledWith("payment")
  })

  it("moves the target to see the odds change, then saves it", () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
    const onSaveTarget = vi.fn(() => Promise.resolve())
    render(
      <BoardMilestoneBanner
        milestones={[
          {
            ...late,
            status: "AT_RISK",
            targetDate: day(11),
            onTime: 0.5,
            bestCaseDate: day(6),
            forecastDate: day(11),
            commitDate: day(15),
            worstCaseDate: day(18),
          },
        ]}
        onSelectCard={vi.fn()}
        onSaveTarget={onSaveTarget}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "Launch v1" }))
    expect(screen.getByText("50")).toBeTruthy()

    const target = screen.getByRole("slider", { name: "Target date" })
    for (let step = 0; step < 4; step++) {
      fireEvent.keyDown(target, { key: "ArrowRight" })
    }

    expect(screen.getByText("85")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /^Move the target to/ }))
    expect(onSaveTarget).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: late.cardId }),
      day(15)
    )
  })

  it("shows a completed milestone without a forecast", () => {
    render(
      <BoardMilestoneBanner milestones={[shipped]} onSelectCard={vi.fn()} />
    )

    expect(screen.getByText("Completed")).toBeTruthy()
    expect(screen.queryByText(/Forecast/)).toBeNull()
  })

  it("renders nothing without milestones", () => {
    const { container } = render(
      <BoardMilestoneBanner milestones={[]} onSelectCard={vi.fn()} />
    )

    expect(container.childElementCount).toBe(0)
  })

  it("folds milestones beyond the first three", () => {
    const many = ["a", "b", "c", "d"].map((id) => ({
      ...late,
      cardId: id,
      title: `Milestone ${id}`,
    }))
    render(<BoardMilestoneBanner milestones={many} onSelectCard={vi.fn()} />)

    expect(screen.queryByText("Milestone d")).toBeNull()
    fireEvent.click(
      screen.getByRole("button", { name: "Show all 4 milestones" })
    )
    expect(screen.getByText("Milestone d")).toBeTruthy()
  })

  it("offers a cut only for milestones that may miss their date", () => {
    const scopeActions = {
      propose: vi.fn(() => new Promise<never>(() => undefined)),
      evaluate: vi.fn(),
      cut: vi.fn(),
    }
    render(
      <BoardMilestoneBanner
        milestones={[late, shipped]}
        onSelectCard={vi.fn()}
        scopeActions={scopeActions}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Propose a scope" }))

    expect(scopeActions.propose).toHaveBeenCalledWith("launch")
    expect(screen.getByText("Cut the scope of Launch v1")).toBeTruthy()
  })

  it("offers a better plan for every milestone with work left", () => {
    const staffingActions = {
      propose: vi.fn(() => new Promise<never>(() => undefined)),
      evaluate: vi.fn(),
      apply: vi.fn(),
    }
    render(
      <BoardMilestoneBanner
        milestones={[late, shipped]}
        onSelectCard={vi.fn()}
        staffingActions={staffingActions}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Optimize the plan" }))

    expect(staffingActions.propose).toHaveBeenCalledWith("launch", {
      people: undefined,
      allowReassignment: false,
    })
    expect(screen.getByText("Optimize the plan for Launch v1")).toBeTruthy()
  })

  it("sums up what the forecasts learned, by size and label on demand", () => {
    render(
      <BoardMilestoneBanner
        milestones={[late]}
        learning={learning}
        onSelectCard={vi.fn()}
      />
    )

    expect(
      screen.getByText("Learned from 48 cards: cards take 1.3× their size.")
    ).toBeTruthy()
    expect(screen.queryByText("backend")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "By size and label" }))

    const rows = screen.getByRole("list", {
      name: "Calibration by size and label",
    })
    expect(rows.textContent).toContain("Size M 1.6× (20 cards)")
    expect(rows.textContent).toContain("backend 1.6× (32 cards)")
    expect(
      screen.getByTitle("8 cards in 10 take 1.0× to 2.5× their size")
    ).toBeTruthy()
  })

  it("says the default ranges are used when nothing was learned", () => {
    render(
      <BoardMilestoneBanner
        milestones={[late]}
        learning={{
          ...learning,
          team: { ...learning.team, cardCount: 0 },
          sizes: [],
          labels: [],
        }}
        onSelectCard={vi.fn()}
      />
    )

    expect(
      screen.getByText(
        "Forecasts use the default size ranges: no card to learn from yet."
      )
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "By size and label" })
    ).toBeNull()
  })
})
