import { expect, test } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

test("a page written in the docs is still there after a reload", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page.goto(`/app/projects/${seeded.projectId}/docs`)

  await page.getByRole("button", { name: "New", exact: true }).click()
  await page.getByRole("menuitem", { name: "Blank page" }).click()
  await page.waitForURL(/\/docs\/[0-9a-f-]{36}$/)

  await page.getByLabel("Title", { exact: true }).fill("Launch spec")
  const content = page.getByRole("textbox", { name: /^Content of/ })
  await content.click()
  await page.keyboard.type("# Goals")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Ship by **March** for the fair.")
  await page.keyboard.press("Enter")
  await page.keyboard.type("[] Book the booth")
  await expect(page.getByRole("status")).toHaveText("Saved")

  await page.reload()

  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Launch spec"
  )
  await expect(content.getByRole("heading", { name: "Goals" })).toBeVisible()
  await expect(content.locator("strong")).toHaveText("March")
  await expect(content.getByRole("checkbox", { name: "Done" })).toBeVisible()
  await expect(
    page.getByRole("tree", { name: "Pages" }).getByText("Launch spec")
  ).toBeVisible()
})

test("a page from a template goes to the trash and comes back", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page.goto(`/app/projects/${seeded.projectId}/docs`)

  await page.getByRole("button", { name: /^Meeting notes/ }).click()
  await page.waitForURL(/\/docs\/[0-9a-f-]{36}$/)
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Meeting notes"
  )
  await expect(
    page.getByRole("heading", { name: "Action items" })
  ).toBeVisible()

  const tree = page.getByRole("tree", { name: "Pages" })
  await tree.getByRole("button", { name: "Actions for Meeting notes" }).click()
  await page.getByRole("menuitem", { name: "Move to trash" }).click()
  await expect(tree).toBeHidden()
  await page.waitForURL(/\/docs$/)

  await page.getByRole("button", { name: "Trash", exact: true }).click()
  const trash = page.getByRole("dialog", { name: "Trash" })
  await trash.getByRole("button", { name: "Restore" }).click()
  await trash.getByRole("button", { name: "Close" }).click()

  await expect(tree.getByText("Meeting notes")).toBeVisible()
})
