import type { Page } from "@playwright/test"

import { seedBoard, signIn } from "./seeded-board"

/** Signs a new user in and opens their project's Docs tab. */
export async function openDocs(page: Page) {
  const seeded = await seedBoard(page, "BASIC")
  await signIn(page, seeded)
  await page.goto(`/app/projects/${seeded.projectId}/docs`)
  return seeded
}

/** Creates a blank page from the sidebar and waits for it to open, in place of the one that was. */
export async function createBlankPage(page: Page) {
  const before = page.url()
  await page.getByRole("button", { name: "New", exact: true }).click()
  await page.getByRole("menuitem", { name: "Blank page" }).click()
  await page.waitForURL(
    (url) => url.href !== before && /\/docs\/[0-9a-f-]{36}$/.test(url.href)
  )
}

/** Adds a file from the `/` menu, where the cursor is. */
export async function addFile(
  page: Page,
  block: "image" | "file",
  file: { name: string; mimeType: string; buffer: Buffer }
) {
  const chooser = page.waitForEvent("filechooser")
  await page.keyboard.type(`/${block}`)
  await page.keyboard.press("Enter")
  await (await chooser).setFiles(file)
}
