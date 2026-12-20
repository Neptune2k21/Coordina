import type { Page } from "@playwright/test"

import { seedBoard, signIn } from "./seeded-board"

/** Signs a new user in and opens their project's Docs tab. */
export async function openDocs(page: Page) {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page.goto(`/app/projects/${seeded.projectId}/docs`)
  return seeded
}

/** Creates a blank page from the sidebar and waits for it to open. */
export async function createBlankPage(page: Page) {
  await page.getByRole("button", { name: "New", exact: true }).click()
  await page.getByRole("menuitem", { name: "Blank page" }).click()
  await page.waitForURL(/\/docs\/[0-9a-f-]{36}$/)
}
