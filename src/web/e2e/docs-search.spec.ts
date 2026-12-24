import { expect, test, type Page } from "@playwright/test"

import { openDocs } from "./support/docs"
import { apiUrl, type SeededBoard } from "./support/seeded-board"

const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
})

/** Writes a page through the API: a title and its blocks. */
async function writePage(
  page: Page,
  seeded: SeededBoard,
  title: string,
  content: object[]
) {
  const docs = `${apiUrl}${seeded.projectPath}/docs`
  const headers = { Authorization: `Bearer ${seeded.accessToken}` }
  const created = await page.request.post(docs, { headers, data: { title } })
  expect(created.ok()).toBe(true)
  const { page: summary, revision } = (await created.json()) as {
    page: { id: string }
    revision: number
  }
  const saved = await page.request.put(`${docs}/${summary.id}/content`, {
    headers,
    data: {
      content: { type: "doc", content },
      schemaVersion: 1,
      baseRevision: revision,
    },
  })
  expect(saved.ok()).toBe(true)
  return summary.id
}

const field = (page: Page) =>
  page.getByRole("combobox", { name: "Search pages" })
const results = (page: Page) =>
  page.getByRole("listbox", { name: "Pages found" })

test("a search opens a page where it says it, and Back returns to the results", async ({
  page,
}) => {
  const seeded = await openDocs(page)
  const filler = Array.from({ length: 60 }, (_, line) =>
    paragraph(`Line ${line} of the specification.`)
  )
  const spec = await writePage(page, seeded, "Payment specification", [
    ...filler,
    {
      type: "toggle",
      content: [
        paragraph("Details"),
        paragraph("Customers are refunded within five days."),
      ],
    },
    ...filler,
  ])
  await writePage(page, seeded, "Refund policy", [
    paragraph("Support approves them."),
  ])

  await field(page).click()
  await page.keyboard.type("refund customer")
  const hit = results(page).getByRole("option", {
    name: /Payment specification/,
  })
  await expect(hit.locator("mark")).toHaveText(["Customers", "refunded"])
  await expect(results(page).getByRole("option")).toHaveCount(1)
  // The highlight stays on its line when the window is resized.
  await page.setViewportSize({ width: 1000, height: 720 })
  await expect
    .poll(async () => {
      const highlight = await results(page).locator("> span").boundingBox()
      return highlight?.width === (await hit.boundingBox())?.width
    })
    .toBe(true)
  await page.keyboard.press("Enter")

  await expect(page).toHaveURL(new RegExp(`/docs/${spec}$`))
  await expect(
    page.getByText("Customers are refunded within five days.")
  ).toBeInViewport()
  await expect(field(page)).toHaveValue("")

  await page.goBack()
  await expect(field(page)).toHaveValue("refund customer")
  await expect(hit).toBeVisible()
  await page.goBack()
  await expect(results(page)).toBeHidden()
  await expect(
    page.getByRole("heading", { name: "Documents", exact: true })
  ).toBeVisible()
})

test("Ctrl K hands what was typed to the search in the pages", async ({
  page,
}) => {
  const seeded = await openDocs(page)
  await writePage(page, seeded, "Release process", [
    paragraph("Rolling back takes one command."),
  ])
  await page.goto(`/app/projects/${seeded.projectId}`)
  await expect(
    page.getByRole("navigation", { name: "Project views" })
  ).toBeVisible()

  await page.keyboard.press("Control+k")
  await page.keyboard.type("rollback command")
  await page.getByRole("option", { name: /Search pages for/ }).click()
  await expect(field(page)).toHaveValue("rollback command")

  await field(page).fill("rolling command")
  await expect(results(page).getByRole("option")).toContainText(
    "Release process"
  )
})
