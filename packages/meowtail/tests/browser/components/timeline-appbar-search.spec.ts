import { expect, test } from "@playwright/test";

test("timeline keeps status facts, marker and action at narrow width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/canvas.html?story=timeline");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const running = page.locator('[data-slot="timeline-item"][data-status="running"]');
  await expect(running).toContainText("In progress");
  await expect(running.locator('[data-slot="status-dot"]')).toHaveAttribute(
    "data-status",
    "running",
  );
  await expect(page.getByRole("button", { name: "View details" })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("timeline-narrow.png") });
});

test("app bar preserves title, status and action on a narrow surface", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/canvas.html?story=app-bar");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const bar = page.locator('[data-slot="app-bar"]').filter({ hasText: "Project review" });
  await expect(
    bar.getByRole("heading", { name: "Project review and delivery workspace" }),
  ).toBeVisible();
  await expect(bar).toContainText("Changes saved");
  await expect(bar.getByRole("button", { name: "Share" })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("app-bar-narrow.png") });
});

test("Field label names and focuses the real search input and filtering works", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=search-input");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const search = page.getByRole("searchbox", { name: "Search in the current project" });
  await page.getByText("Search in the current project", { exact: true }).click();
  await expect(search).toBeFocused();
  await search.fill("theme");
  await expect(page.locator("[data-search-count]")).toHaveText("1 local result");
  await expect(page.locator('[data-search-title="Theme design notes"]')).toBeVisible();
  await expect(page.locator('[data-search-title="Component usage guide"]')).toBeHidden();
});
