import { expect, test } from "@playwright/test";

test("composed list rows keep a mounted panel through expand and collapse", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/canvas.html?story=list-group");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const row = page.getByRole("listitem").filter({ hasText: "Backup connection" });
  const panel = row.locator('[data-slot="list-row-panel"]');
  const original = await panel.elementHandle();
  await expect(panel).toBeHidden();
  await row.getByRole("button", { name: "Toggle details" }).click();
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("Requests use this connection");
  await row.getByRole("button", { name: "Toggle details" }).click();
  await expect(panel).toBeHidden();
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("process group parts retain native summary keyboard and disclosure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/canvas.html?story=process-group");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const group = page
    .locator('[data-slot="process-group"]')
    .filter({ hasText: "Process · 4 steps" })
    .first();
  const summary = group.locator("summary");
  await expect(group).not.toHaveAttribute("open", "");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(group).toHaveAttribute("open", "");
  await expect(group.locator('[data-slot="process-group-body"]')).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(group).not.toHaveAttribute("open", "");
  await expect(summary).toBeFocused();
});
