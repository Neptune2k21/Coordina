import { expect, test } from "@playwright/test"

import { openSeededProject, seedBoard } from "./support/seeded-board"

test("a card is called by its identifier, from the board to Ctrl K and its link", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const seeded = await seedBoard(page, "BASIC")
  const card = seeded.board.lists[0].cards[0]
  expect(card.identifier).toBe("E2E-1")
  await openSeededProject(page, seeded)
  await expect(
    page.getByRole("article").filter({ hasText: card.title })
  ).toContainText("E2E-1")

  await page.keyboard.press("Control+k")
  await page.keyboard.type("e2e-1")
  await expect(
    page.getByRole("option", { selected: true, name: card.title })
  ).toBeVisible()
  await page.keyboard.press("Enter")

  const panel = page.getByRole("dialog", { name: card.title })
  await expect(panel).toBeFocused()
  await panel.getByRole("button", { name: "Copy the link to E2E-1" }).click()
  await expect(panel.getByText("Link copied")).toBeAttached()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  await page.keyboard.press("Escape")
  await expect(panel).toBeHidden()

  await page.goto(link)
  await expect(panel).toBeVisible()
})

test("changing a project's key renames its cards, and links still open them", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  const card = seeded.board.lists[0].cards[0]
  await openSeededProject(page, seeded)
  await page
    .getByRole("navigation", { name: "Project views" })
    .getByText("Settings")
    .click()

  const key = page.getByLabel("Key", { exact: true })
  await key.fill("2x")
  await page.getByRole("button", { name: "Save details" }).click()
  await expect(page.getByRole("alert")).toContainText("starting with a letter")

  await key.fill("web")
  await expect(page.getByText(/WEB-1, WEB-2/)).toBeVisible()
  await page.getByRole("button", { name: "Save details" }).click()
  await expect(page.getByText("Saved.")).toBeVisible()

  await page.goto(`/app/projects/${seeded.projectId}?card=${card.id}`)
  await expect(
    page
      .getByRole("dialog", { name: card.title })
      .getByRole("button", { name: "Copy the link to WEB-1" })
  ).toBeVisible()
})
