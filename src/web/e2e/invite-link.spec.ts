import { expect, test } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

test("an invite link brings a new teammate into the workspace", async ({
  browser,
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Settings" })
    .click()
  await page.getByRole("button", { name: "Create an invite link" }).click()
  const link = (await page.getByLabel("Invite link").textContent()) ?? ""
  expect(link).toMatch(/\/join\/\w+/)

  const guest = await browser.newContext()
  const guestPage = await guest.newPage()
  await guestPage.goto(link)

  await expect(guestPage).toHaveURL(/\/signup$/)
  await expect(guestPage.getByRole("status")).toContainText("join your team")
  await guestPage.getByLabel("Full name").fill("Grace Hopper")
  await guestPage.getByLabel("Email").fill(`grace-${Date.now()}@coordina.test`)
  await guestPage.getByLabel("Password").fill("Password123!")
  await guestPage.getByRole("button", { name: /^create account$/i }).click()

  await expect(
    guestPage.getByRole("heading", { name: "My work" })
  ).toBeVisible()
  await expect(
    guestPage.getByRole("button", { name: "Workspace: E2E team" })
  ).toBeVisible()
  await guest.close()
})
