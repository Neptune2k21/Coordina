import { expect, test } from "@playwright/test"

import type { Board } from "../src/types/task"
import { apiUrl, openSeededProject, seedBoard } from "./support/seeded-board"

test("a new board's milestones say the forecast uses the default ranges", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  const headers = { Authorization: `Bearer ${seeded.accessToken}` }
  const boardPath = `${apiUrl}${seeded.projectPath}/boards/${seeded.board.id}`
  const created = await page.request.post(
    `${boardPath}/lists/${seeded.board.lists[0].id}/cards`,
    { data: { title: "Launch", size: "M" }, headers }
  )
  const launch = ((await created.json()) as Board).lists
    .flatMap((list) => list.cards)
    .find((card) => card.title === "Launch")!
  const dated = await page.request.patch(`${boardPath}/cards/${launch.id}`, {
    data: { milestoneDate: "2099-01-15" },
    headers,
  })
  expect(dated.ok()).toBe(true)

  await openSeededProject(page, seeded)

  const milestones = page.getByRole("region", { name: "Milestones" })
  await expect(milestones.getByText("Launch")).toBeVisible()
  await expect(
    milestones.getByText(
      "Forecasts use the default size ranges: no card to learn from yet."
    )
  ).toBeVisible()
})
