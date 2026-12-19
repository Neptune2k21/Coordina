import { expect, test } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

test("the sidebar stays on every screen and opens a project in one click", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  const sidebar = page.getByRole("navigation", { name: "Main" })

  await sidebar.getByRole("link", { name: "E2E", exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/app/projects/${seeded.projectId}$`))
  await expect(sidebar).toBeVisible()

  await page
    .getByRole("navigation", { name: "Project views" })
    .getByRole("link", { name: "Settings" })
    .click()
  await expect(page).toHaveURL(/\/settings$/)
  await page.reload()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByLabel("Project name")).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(new RegExp(`/app/projects/${seeded.projectId}$`))

  await sidebar.getByRole("link", { name: "My work" }).click()
  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()
})

test("keyboard shortcuts move between the main screens", async ({ page }) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()

  await page.keyboard.press("g")
  await page.keyboard.press("p")
  await expect(page).toHaveURL(/\/app\/projects$/)

  await page.keyboard.press("g")
  await page.keyboard.press("w")
  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()
})

test("the old workspace settings address still works", async ({ page }) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)

  await page.goto("/app/workspace-settings")

  await expect(page).toHaveURL(/\/app\/settings$/)
})
