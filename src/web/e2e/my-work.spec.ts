import { expect, test } from "@playwright/test"

import { seedBoard, signIn } from "./support/seeded-board"

test("My work lands after sign-in and opens a card on its board", async ({
  page,
}) => {
  const seeded = await seedBoard(page, "BASIC")

  await signIn(page, seeded)

  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible()
  // The seeded cards have no owner yet, so they wait in Up for grabs.
  const free = page.getByRole("region", { name: "Up for grabs" })
  const first = free.getByRole("button").first()
  await expect(first).toBeVisible()
  const title =
    (await first.locator("span.truncate").first().textContent()) ?? ""

  await first.click()

  await expect(page).toHaveURL(new RegExp(`/app/projects/${seeded.projectId}$`))
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: title })
  ).toBeVisible()
})
