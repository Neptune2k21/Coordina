import { expect, test } from "@playwright/test"

import { addFile, createBlankPage, openDocs } from "./support/docs"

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
  await page.getByRole("menuitem", { name: "List" }).hover()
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

test("tables grow with Tab and the toolbar, and columns sit side by side", async ({
  page,
}) => {
  await openDocs(page)
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  const keys = page.keyboard
  await content.click()

  await keys.type("/table")
  await keys.press("Enter")
  for (const text of ["Card", "Size", "Owner", "Checkout", "L", "Sam"]) {
    await keys.type(text)
    await keys.press("Tab")
  }
  await page.getByRole("button", { name: "Column right" }).click()
  await keys.type("Risk")
  await expect(content.locator("table tr").first().locator("th")).toHaveCount(4)

  await content.locator(":scope > p").last().click()
  await keys.type("/2 col")
  await keys.press("Enter")
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.request().postData()?.includes("Right side") === true
  )
  await keys.type("Right side")
  await expect(content.locator("[data-type=column]").nth(1)).toHaveText(
    "Right side"
  )

  await saved
  await page.reload()

  // The new column sits right of the cursor's cell, which holds "Risk" now.
  await expect(
    content.locator("table tr").nth(2).locator("td").nth(1)
  ).toHaveText("Risk")
  await expect(content.locator("[data-type=column]")).toHaveCount(2)
})

/** A tiny valid PNG: one green pixel. */
const pixel = {
  name: "pixel.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  ),
}

test("an image and a cover stay on the page", async ({ page }) => {
  await openDocs(page)
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  await content.click()

  await addFile(page, "image", pixel)
  await expect(
    content.locator("figure[data-type=image][data-state=ready]")
  ).toBeVisible()

  await page.getByRole("button", { name: "Add cover" }).click()
  const saved = page.waitForResponse(
    (response) => response.request().method() === "PATCH" && response.ok()
  )
  await page.getByRole("button", { name: "dusk gradient" }).click()
  await saved
  await expect(page.getByRole("status")).toHaveText("Saved")

  await page.reload()

  await expect(
    content.locator("figure[data-type=image][data-state=ready]")
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "Add cover" })).toHaveCount(0)
})

test("an image copied to another page is copied with its file", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openDocs(page)
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  const image = content.locator("figure[data-type=image][data-state=ready]")
  await content.click()
  await addFile(page, "image", pixel)
  await expect(image).toBeVisible()
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.press("ControlOrMeta+c")
  const first = page.url()

  await createBlankPage(page)
  await expect.poll(() => page.url()).not.toBe(first)
  await content.click()
  const copied = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().endsWith("/files") &&
      response.ok()
  )
  await page.keyboard.press("ControlOrMeta+v")
  const copy = (await (await copied).json()) as { id: string }
  await page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.request().postData()?.includes(copy.id) === true
  )
  await page.reload()

  await expect(image).toBeVisible()
})

test("a file with a virus is refused, and nothing runs that the app did not bring", async ({
  page,
}) => {
  await openDocs(page)
  await createBlankPage(page)
  const content = page.getByRole("textbox", { name: /^Content of/ })
  await content.click()
  // The EICAR test file, harmless but known to every antivirus.
  await addFile(page, "file", {
    name: "report.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(
      [
        "X5O!P%@AP[4\\PZX54(P^)7CC)7}$",
        "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*",
      ].join("")
    ),
  })
  await expect(page.getByText("a virus was found in it")).toBeVisible()
  await expect(content.locator("[data-type=file]")).toHaveCount(0)

  const ran = await page.evaluate(() => {
    const script = document.createElement("script")
    script.textContent = "window.injected = true"
    document.body.append(script)
    return "injected" in window
  })
  expect(ran).toBe(false)
})

const megabyte = 1024 * 1024
for (const { size, message } of [
  { size: 25 * megabyte + 1, message: "Files are 25 MB at most." },
  // Far past the limit, the API answers without reading the file.
  { size: 40 * megabyte, message: "video.bin is too large." },
]) {
  test(`a file of ${size} bytes is refused with a reason`, async ({ page }) => {
    await openDocs(page)
    await createBlankPage(page)
    const content = page.getByRole("textbox", { name: /^Content of/ })
    await content.click()

    await addFile(page, "file", {
      name: "video.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.alloc(size),
    })

    await expect(page.getByText(message)).toBeVisible()
    await expect(content.locator("[data-type=file]")).toHaveCount(0)
  })
}
