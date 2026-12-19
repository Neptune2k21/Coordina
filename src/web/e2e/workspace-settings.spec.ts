import { expect, test, type Page } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

async function openWorkspaceSettings(page: Page) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Settings" })
    .click()
  await expect(page).toHaveURL(/\/app\/settings$/)
}

test("a renamed workspace keeps its new name after a reload", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await openWorkspaceSettings(page)

  const nameSection = page.getByRole("region", { name: "Name" })
  await nameSection.getByLabel("Workspace name").fill("Release Team")
  await nameSection.getByRole("button", { name: "Save name" }).click()

  await expect(nameSection.getByRole("status")).toHaveText("Workspace renamed.")
  await expect(
    page.getByRole("heading", { name: "Release Team" })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Release Team" })
  ).toBeVisible()
})

test("a workspace is deleted only once its name is typed", async ({ page }) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await openWorkspaceSettings(page)

  const deleteSection = page.getByRole("region", { name: "Delete workspace" })
  const deleteButton = deleteSection.getByRole("button", {
    name: "Delete workspace",
  })
  await deleteSection.getByLabel("Workspace name").fill("E2E")
  await expect(deleteButton).toBeDisabled()

  await deleteSection.getByLabel("Workspace name").fill("E2E team")
  await deleteButton.click()

  await expect(page).toHaveURL(/\/app$/)
  await expect(
    page.getByRole("heading", { name: "Name your workspace" })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Name your workspace" })
  ).toBeVisible()
})
