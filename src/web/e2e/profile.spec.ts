import { expect, test, type Page } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

async function openProfile(page: Page) {
  await page.getByRole("button", { name: "User actions" }).first().click()
  await page.getByRole("menuitem", { name: "Profile" }).click()
  await expect(page).toHaveURL(/\/app\/profile$/)
}

test("a new name shows across the app and survives a reload", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await openProfile(page)

  await page.getByLabel("Full name").fill("Countess Lovelace")
  await page.getByRole("button", { name: "Save name" }).click()

  await expect(page.getByRole("status")).toHaveText("Name saved.")
  await expect(
    page.getByRole("heading", { name: "Countess Lovelace" })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Countess Lovelace" })
  ).toBeVisible()
})

test("a new password signs out the other browsers, not this one", async ({
  browser,
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  const elsewhere = await browser.newPage()
  await signIn(elsewhere, seeded)
  await signIn(page, seeded)
  await openProfile(page)

  await page.getByLabel("Current password").fill("Password123!")
  await page.getByLabel("New password", { exact: true }).fill("NewPassword456!")
  await page.getByLabel("Confirm new password").fill("NewPassword456!")
  await page.getByRole("button", { name: "Change password" }).click()

  await expect(page.getByRole("status")).toHaveText(
    "Password changed. Other sessions are signed out."
  )
  await page.reload()
  await expect(page).toHaveURL(/\/app\/profile$/)
  await expect(page.getByLabel("Current password")).toBeVisible()
  await elsewhere.reload()
  await expect(elsewhere).toHaveURL(/\/login$/)
  await elsewhere.close()
})

test("a wrong current password is shown on its field", async ({ page }) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await openProfile(page)

  await page.getByLabel("Current password").fill("WrongPassword1!")
  await page.getByLabel("New password", { exact: true }).fill("NewPassword456!")
  await page.getByLabel("Confirm new password").fill("NewPassword456!")
  await page.getByRole("button", { name: "Change password" }).click()

  await expect(page.getByText("Current password is incorrect.")).toBeVisible()
  await expect(page).toHaveURL(/\/app\/profile$/)
})
