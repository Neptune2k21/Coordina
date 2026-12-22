import { expect, test, type Page } from "@playwright/test"

import { createBlankPage, openDocs } from "./support/docs"

const contentOf = (page: Page) =>
  page.getByRole("textbox", { name: /^Content of/ })

/** Waits for the save that holds `text`. */
const savedWith = (page: Page, text: string) =>
  page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().endsWith("/content") &&
      response.request().postData()?.includes(text) === true
  )

test("a card mentioned in a decision links the page and the board both ways", async ({
  page,
}) => {
  const seeded = await openDocs(page)
  const card = seeded.board.lists.flatMap((list) => list.cards)[0]
  await createBlankPage(page)
  await page
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Payment spec")
  const content = contentOf(page)
  const keys = page.keyboard
  await content.click()

  await keys.type("/decision")
  await keys.press("Enter")
  await keys.type(`Cards only for @${card.title.slice(0, 6)}`)
  await expect(
    page.getByRole("listbox", { name: "Mention" }).getByRole("option").first()
  ).toContainText(card.title)
  await keys.press("Enter")
  const saved = savedWith(page, "no cash")
  await keys.type("no cash")
  await saved

  const chip = content.locator(".doc-mention", { hasText: card.title })
  await expect(chip).toBeVisible()
  await expect(page.getByText("0 of 1 done")).toBeVisible()

  await chip.click()
  await page.waitForURL(/\?card=/)
  const panel = page.getByRole("dialog")
  await expect(panel.getByText("Cards only for")).toBeVisible()
  await panel
    .getByRole("button", { name: /Payment spec/ })
    .first()
    .click()

  await page.waitForURL(/\/docs\/[0-9a-f-]{36}$/)
  await expect(content.locator("[data-type=decision]")).toContainText("no cash")
})

test("a page shows the pages that mention it", async ({ page }) => {
  await openDocs(page)
  await createBlankPage(page)
  await page
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Pricing")
  await expect(
    page.getByRole("complementary").getByText("Pricing")
  ).toBeVisible()

  await createBlankPage(page)
  await page
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Launch notes")
  await contentOf(page).click()
  await page.keyboard.type("See @pric")
  const saved = savedWith(page, '"mention"')
  await page.keyboard.press("Enter")
  await saved
  await contentOf(page).locator(".doc-mention").click()

  await expect(
    page.getByRole("textbox", { name: "Title", exact: true })
  ).toHaveValue("Pricing")
  await page
    .getByRole("region", { name: "Mentioned in" })
    .getByRole("button", { name: /Launch notes/ })
    .click()
  await expect(
    page.getByRole("textbox", { name: "Title", exact: true })
  ).toHaveValue("Launch notes")
})

test("a card list is filtered by changing the words of its sentence", async ({
  page,
}) => {
  const seeded = await openDocs(page)
  const inProgress = seeded.board.lists.find(
    (list) => list.taskStatus === "IN_PROGRESS"
  )!
  const cards = seeded.board.lists.flatMap((list) => list.cards)
  await createBlankPage(page)
  const content = contentOf(page)
  await content.click()
  await page.keyboard.type("/")
  await page
    .getByRole("group", { name: "From your project" })
    .getByRole("option", { name: "Card list" })
    .click()
  const block = content.getByRole("region", { name: "Cards" })
  const rows = block.getByRole("listitem")
  const lit = block.locator('[data-lit="true"]')
  await expect(rows).toHaveCount(cards.length)

  // Pointing at a list lights up its cards before anything is chosen.
  await block.getByRole("button", { name: "List: any list" }).click()
  await page.getByRole("option", { name: inProgress.title }).hover()
  await expect(lit).toHaveCount(inProgress.cards.length)
  await expect(rows).toHaveCount(cards.length)

  const saved = savedWith(page, inProgress.id)
  await page.getByRole("option", { name: inProgress.title }).click()
  await saved
  await page.reload()
  await expect(rows).toHaveCount(inProgress.cards.length)

  await block.getByRole("button", { name: "Show all cards" }).click()
  await expect(rows).toHaveCount(cards.length)
})
