import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { MentionChip } from "@/features/docs/components/mention-chip"
import {
  noLinks,
  type LinkedCard,
  type ProjectLinks,
} from "@/features/docs/model/project-links"
import type { BoardMilestone } from "@/types/task"

const linked = (details: object) =>
  ({
    card: {
      id: "card",
      title: "Checkout",
      isCompleted: false,
      milestoneDate: null,
      size: "M",
      assignees: [],
      dependencies: [],
      ...details,
    },
    list: { id: "list", title: "To do", taskStatus: "TODO" },
  }) as unknown as LinkedCard

const loaded = (links: Partial<ProjectLinks> = {}): ProjectLinks => ({
  ...noLinks,
  isLoaded: true,
  ...links,
})

function show(kind: "card" | "page", label: string, links: ProjectLinks) {
  const onOpen = vi.fn()
  render(
    <MentionChip
      kind={kind}
      id={kind}
      label={label}
      links={links}
      onOpen={onOpen}
    />
  )
  return onOpen
}

describe("a mention", () => {
  afterEach(cleanup)

  it("shows the card's name now, not the one it was written with, and opens it", () => {
    const onOpen = show(
      "card",
      "Old name",
      loaded({ cards: new Map([["card", linked({})]]) })
    )

    fireEvent.click(screen.getByRole("button", { name: /Checkout/ }))

    expect(screen.queryByText(/Old name/)).toBeNull()
    expect(onOpen).toHaveBeenCalledWith("card", "card")
  })

  it("shows a milestone's chance to be on time", () => {
    show(
      "card",
      "",
      loaded({
        cards: new Map([["card", linked({ milestoneDate: "2027-03-01" })]]),
        milestones: new Map([["card", { onTime: 0.72 } as BoardMilestone]]),
      })
    )
    expect(screen.getByRole("button").textContent).toContain("72%")
  })

  it("keeps the name of a deleted card, which no longer opens", () => {
    show("card", "Checkout", loaded())
    expect(screen.getByText("Checkout")).toBeTruthy()
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("never names a page the reader cannot open", () => {
    show("page", "Salaries", loaded())
    expect(screen.queryByText(/Salaries/)).toBeNull()
    expect(screen.getByText("A page you cannot open")).toBeTruthy()
  })
})
