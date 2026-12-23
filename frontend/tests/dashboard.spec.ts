import { expect, type Page, test } from "@playwright/test"
import type { UserPublic } from "../src/client"

const signedInUser: UserPublic = {
  id: "5a3d1e9c-7b2f-4c8a-9d61-2f4b8c1e0a73",
  email: "ada.lovelace@example.com",
  full_name: "Ada Lovelace",
  is_active: true,
  is_superuser: false,
}

const userWithoutFullName: UserPublic = {
  ...signedInUser,
  full_name: null,
}

const greetingLine = "Welcome back, nice to see you again!!!"
const qaLines = ["Studio QA check", "Studio QA check two"]

/**
 * The dashboard header is static markup, so the test drives the real dashboard
 * screen but stands in for the backend: an access token in localStorage gets
 * past the layout's `isLoggedIn` guard and the one request the page makes
 * (`GET /users/me`) is answered from the fixture.
 */
async function openDashboard(page: Page, user: UserPublic) {
  await page.addInitScript(() => {
    window.localStorage.setItem("access_token", "fake-access-token")
  })
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: user }),
  )
  await page.goto("/")
}

test.describe("Dashboard header", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Shows the Studio QA check lines below the welcome message", async ({
    page,
  }) => {
    await openDashboard(page, signedInUser)

    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText("Hi, Ada Lovelace 👋")

    // The header's own block: the greeting plus the QA lines under it, in order.
    const headerLines = heading.locator("..").locator("p")
    await expect(headerLines).toHaveText([greetingLine, ...qaLines])

    // Each QA line is styled like the welcome line it sits under, not as body text.
    const welcomeColor = await headerLines
      .nth(0)
      .evaluate((element) => getComputedStyle(element).color)
    for (const index of qaLines.map((_, offset) => offset + 1)) {
      await expect(headerLines.nth(index)).toHaveCSS("color", welcomeColor)
    }
  })

  test("Keeps the greeting by email and the Studio QA check lines when the user has no full name", async ({
    page,
  }) => {
    await openDashboard(page, userWithoutFullName)

    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText("Hi, ada.lovelace@example.com 👋")

    const headerLines = heading.locator("..").locator("p")
    await expect(headerLines).toHaveText([greetingLine, ...qaLines])
  })
})
