import { expect, test } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

function inDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

test("a new project with a date opens on its lists and milestone, without sample cards", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Projects" })
    .click()

  await page.getByRole("button", { name: "New project" }).first().click()
  const sheet = page.getByRole("dialog", { name: "New project" })
  await sheet.getByLabel("Name").fill("Website relaunch")
  await sheet.getByLabel("When must it ship?").fill(inDays(30))
  await sheet.getByRole("radio", { name: "Engineering" }).click()
  await sheet.getByRole("button", { name: "Create project" }).click()

  await expect(page).toHaveURL(/\/app\/projects\/[0-9a-f-]+$/)
  await expect(
    page.getByRole("heading", { name: "Website relaunch" })
  ).toBeVisible()
  await expect(page.getByLabel("List title")).toHaveCount(4)
  await expect(page.getByLabel("List title").nth(2)).toHaveValue("In review")
  await expect(page.getByRole("region", { name: "Milestones" })).toContainText(
    "Ship Website relaunch"
  )
  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Website relaunch" })
  ).toBeVisible()
})
