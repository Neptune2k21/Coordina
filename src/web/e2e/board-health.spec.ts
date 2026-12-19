import { expect, test } from "@playwright/test"

import { openSeededProject, seedBoard } from "./support/seeded-board"

test("board health agrees with the planning panel on blocked work", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  const waiting = seeded.board.lists
    .flatMap((list) => list.cards)
    .filter(
      (card) =>
        !card.isCompleted &&
        card.dependencies.some((dependency) => !dependency.isCompleted)
    ).length

  expect(waiting).toBeGreaterThan(0)

  await openSeededProject(page, seeded)

  const insights = page.getByRole("button", { name: "Plan", exact: true })
  await expect(insights).toBeVisible()

  if ((await insights.getAttribute("aria-pressed")) !== "true") {
    await insights.click()
  }

  const plan = page.getByRole("complementary", { name: "Plan" })

  await expect(
    plan.getByText(new RegExp(`^${waiting} cards? waiting on another card\\.$`))
  ).toBeVisible()
  await expect(plan).toContainText(new RegExp(`${waiting}\\s*blocked`))
})
