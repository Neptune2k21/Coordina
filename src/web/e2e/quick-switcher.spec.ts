import { expect, test, type Page } from "@playwright/test"

import { createBlankPage, openDocs } from "./support/docs"
import { apiUrl, openSeededProject, seedBoard } from "./support/seeded-board"

const switcher = (page: Page) => page.getByRole("dialog", { name: "Jump to" })

test("Ctrl K jumps between the cards of the open board, and to a milestone's forecast", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")
  const [first, second, launch] = seeded.board.lists.flatMap(
    (list) => list.cards
  )
  const cards = `${apiUrl}${seeded.projectPath}/boards/${seeded.board.id}/cards`
  const headers = { Authorization: `Bearer ${seeded.accessToken}` }
  const renamed = await page.request.patch(`${cards}/${launch.id}`, {
    headers,
    data: { title: "Public launch", milestoneDate: "2028-06-01" },
  })
  expect(renamed.ok()).toBe(true)
  await openSeededProject(page, seeded)
  await expect(page.getByText(first.title).first()).toBeVisible()

  for (const card of [first, second]) {
    await page.keyboard.press("Control+k")
    await page.keyboard.type(card.title)
    await page.keyboard.press("Enter")
    await expect(switcher(page)).toBeHidden()
    await expect(page.getByRole("dialog", { name: card.title })).toBeVisible()
  }

  await page.keyboard.press("Control+k")
  await page.keyboard.type("lanuch")
  await expect(
    switcher(page).getByRole("option", { name: /Public launch/ })
  ).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("dialog", { name: "Public launch" })
  ).toBeVisible()
})

test("Ctrl K finds a page from the editor, and Escape gives the cursor back", async ({
  page,
}) => {
  await openDocs(page)
  await createBlankPage(page)
  const title = page.getByRole("textbox", { name: "Title", exact: true })
  await title.fill("Élan commercial")
  await expect(
    page.getByRole("complementary").getByText("Élan commercial")
  ).toBeVisible()
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  await content.click()
  await page.keyboard.type("Before")

  await page.keyboard.press("Control+k")
  await expect(
    switcher(page).getByRole("group", { name: "Opened last" })
  ).toContainText("Élan commercial")
  await page.keyboard.press("Escape")
  await expect(content).toBeFocused()
  await page.keyboard.type(" and after")
  await expect(content).toContainText("Before and after")

  await page.goto("/app")
  await page.getByRole("button", { name: "Jump to" }).click()
  await page.keyboard.type("commercial elan")
  await page.keyboard.press("Enter")
  await expect(title).toHaveValue("Élan commercial")
})
