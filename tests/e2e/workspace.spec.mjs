import { test, expect } from "@playwright/test";

const routes = [
  ["integrations", "Integrations"],
  ["tests", "API Tests"],
  ["security", "Security review"],
  ["events", "Events"],
  ["alerts", "Alerts"],
  ["permissions", "Permissions"],
  ["schema", "Schema Lab"],
  ["audit", "Audit log"],
  ["connections", "External connections"],
  ["notifications", "Notifications"],
  ["plans", "Plans & billing"],
  ["launch", "Security & launch"],
  ["guide", "User guide"],
];

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("every workspace route opens and marks the active navigation item", async ({ page }) => {
  for (const [route, title] of routes) {
    await page.locator(`.nav-link[data-page="${route}"]`).click();
    await expect(page.locator("#genericPage")).toBeVisible();
    await expect(page.locator("#genericTitle")).toHaveText(title);
    await expect(page.locator(`.nav-link[data-page="${route}"]`)).toHaveAttribute("aria-current", "page");
  }
  await page.locator('.nav-link[data-page="overview"]').click();
  await expect(page.locator("#overviewPage")).toBeVisible();
});

test("integration dialog opens, focuses its first field, and closes", async ({ page }) => {
  await page.getByRole("button", { name: /add integration/i }).click();
  const dialog = page.locator("#modalBackdrop");
  await expect(dialog).toBeVisible();
  await expect(page.locator("#integrationName")).toBeFocused();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});

test("authentication dialog switches modes and can return to demo", async ({ page }) => {
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Create your workspace account" })).toBeVisible();
  await page.getByRole("button", { name: "Continue in demo mode" }).click();
  await expect(page.locator("#nxAuthBackdrop")).not.toHaveClass(/open/);
});

test("external connections and notification pages state their real setup status", async ({ page }) => {
  await page.locator('.nav-link[data-page="connections"]').click();
  await expect(page.getByText("Provider connection centre")).toBeVisible();
  await expect(page.getByText(/not connected/i)).toHaveCount(0);
  await page.locator('.nav-link[data-page="notifications"]').click();
  await expect(page.getByText("Notification preferences")).toBeVisible();
  await expect(page.getByText(/outbound delivery is inactive/i)).toHaveCount(0);
});

test("mobile navigation opens and closes after route selection", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-specific navigation test");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.locator('.nav-link[data-page="connections"]').click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#genericTitle")).toHaveText("External connections");
});

test("mobile layout has no document-level horizontal overflow", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile viewport regression test");
  for (const [route] of routes) {
    await page.locator(`.nav-link[data-page="${route}"]`).click();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, `Horizontal overflow on route ${route}`).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});

test("no uncaught browser exceptions during core navigation", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [route] of routes) {
    await page.locator(`.nav-link[data-page="${route}"]`).click();
  }
  expect(errors).toEqual([]);
});
