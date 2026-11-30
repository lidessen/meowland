import { expect, test } from "@playwright/test";

test("Section parts keep their heading hierarchy and narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto("/canvas.html?story=section");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await expect(page.getByRole("heading", { name: "Notifications", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nested section", level: 3 })).toBeVisible();
  const grouped = page.locator('[data-slot="section"]').last();
  await expect(grouped.locator('[data-slot="section-title"]')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/canvas.html?story=section-long-content");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const section = page.locator('[data-slot="section"]').first();
  await expect(section.locator('[data-slot="section-title"]')).toBeVisible();
  await expect(section.locator('[data-slot="section-description"]')).toBeVisible();
  await expect(section.getByRole("button", { name: "Preview the digest" })).toBeVisible();
  await expect(section.getByRole("button", { name: "Review recipients" })).toBeVisible();
  await expect(section.locator('[data-slot="section-footer"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const geometry = await section.locator('[data-slot="section-header"]').evaluate((header) => {
    const title = header.querySelector('[data-slot="section-title"]')!.getBoundingClientRect();
    const actions = header.querySelector('[data-slot="section-actions"]')!.getBoundingClientRect();
    return { titleBottom: title.bottom, actionsTop: actions.top };
  });
  expect(geometry.actionsTop).toBeGreaterThanOrEqual(geometry.titleBottom);
});
