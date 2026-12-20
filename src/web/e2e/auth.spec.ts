import { expect, test } from "@playwright/test"

test("a new user signs up, names a workspace and lands on their first project", async ({
  page,
}) => {
  const email = `ada-${Date.now()}@coordina.test`
  const workspaceName = `Ada Labs ${Date.now()}`

  await page.goto("/")
  await page
    .getByRole("navigation", { name: "Site" })
    .getByRole("link", { name: "Create account" })
    .click()
  await expect(page).toHaveURL(/\/signup$/)

  await page.getByLabel("Full name").fill("Ada Lovelace")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill("Password123!")
  await page.getByRole("button", { name: /^create account$/i }).click()

  await expect(
    page.getByRole("heading", { name: "Name your workspace" })
  ).toBeVisible()
  await expect(page.getByLabel("Workspace name")).toHaveValue("Ada's team")
  await page.getByLabel("Workspace name").fill(workspaceName)
  await page.getByRole("button", { name: "Continue" }).click()

  await expect(page).toHaveURL(/\/app\/projects$/)
  await expect(page.getByRole("dialog", { name: "New project" })).toBeVisible()
  await page.keyboard.press("Escape")

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My work" })
    .click()
  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()
  await expect(page.getByRole("main").getByText(workspaceName)).toBeVisible()
  await page.getByRole("button", { name: "User actions" }).click()
  await page.getByRole("menuitem", { name: /sign out/i }).click()

  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill("Password123!")
  await page
    .locator("form")
    .getByRole("button", { name: /sign in to coordina/i })
    .click()

  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()
  await expect(page.getByRole("main").getByText(workspaceName)).toBeVisible()
})
