import { expect, test } from "@playwright/test"

import { createBlankPage, openDocs } from "./support/docs"

test("blocks come from the / menu, the toolbar and the right-click menu", async ({
  page,
}) => {
  await openDocs(page)
  await createBlankPage(page)

  const content = page.getByRole("textbox", { name: /^Content of/ })
  const keys = page.keyboard
  await content.click()

  await keys.type("Checkout ships first")
  await keys.press("Enter")
  await keys.type("/callo")
  await expect(
    page.getByRole("listbox", { name: "Insert a block" })
  ).toContainText("Callout")
  await keys.press("Enter")
  await keys.type("Payments are not live yet.")

  await content.getByText("Checkout ships first").click()
  await keys.press("End")
  await keys.press("Shift+Home")
  await page.getByRole("button", { name: /^Bold/ }).click()

  await content
    .getByText("Payments are not live yet.")
    .click({ button: "right" })
  await page.getByRole("menuitem", { name: "Insert below" }).hover()
  await page.getByRole("menuitem", { name: "Code" }).click()
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().endsWith("/content") &&
      response.request().postData()?.includes("const total = 1") === true
  )
  await keys.type("const total = 1")
  await saved

  await page.reload()

  await expect(content.locator("strong")).toHaveText("Checkout ships first")
  await expect(content.locator("[data-type=callout]")).toContainText(
    "Payments are not live yet."
  )
  await expect(content.locator(".doc-code code")).toHaveText("const total = 1")
})

test("the handle beside a block adds, turns and moves blocks", async ({
  page,
}) => {
  await openDocs(page)
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  await content.click()
  await page.keyboard.type("First line")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Second line")

  // Going from the text to the handle keeps it there.
  await content.getByText("First line").hover()
  await page.getByRole("button", { name: "Add a block below" }).click()
  await page.keyboard.type("divid")
  await page.keyboard.press("Enter")
  await expect(content.locator("hr")).toHaveCount(1)

  await content.getByText("Second line").hover()
  await page.getByRole("button", { name: /Drag to move/ }).click()
  await page.getByRole("menuitem", { name: "To-do list" }).click()
  await expect(content.locator("[data-type=task-item]")).toContainText(
    "Second line"
  )

  await content.getByText("First line").hover()
  const grip = await page
    .getByRole("button", { name: /Drag to move/ })
    .boundingBox()
  const target = await content.locator("[data-type=task-list]").boundingBox()
  await page.mouse.move(grip!.x + grip!.width / 2, grip!.y + grip!.height / 2)
  await page.mouse.down()
  await page.mouse.move(target!.x + 40, target!.y + target!.height + 4, {
    steps: 12,
  })
  await page.mouse.up()

  const order = () =>
    content.evaluate((editor) =>
      [...editor.children]
        .map(
          (block) => block.textContent?.trim() || block.tagName.toLowerCase()
        )
        .filter((label) => label !== "p")
    )
  await expect.poll(order).toEqual(["hr", "Second line", "First line"])
})
