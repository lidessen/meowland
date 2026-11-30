import { expect, test } from "@playwright/test";

test("alerts own priority once while page and sections keep their heading levels", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=alert-header-v2-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await expect(page.getByRole("heading", { level: 1, name: "Review workspace" })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 2, name: "Review details" })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 3, name: "Nested section" })).toHaveCount(1);
  const icon = page.locator('[data-test="icon-alert"]');
  const dot = page.locator('[data-test="dot-alert"]');
  const plain = page.locator('[data-test="plain-alert"]');
  await expect(icon).toHaveAttribute("role", "status");
  await expect(icon.locator('[data-slot="alert-icon"]')).toHaveAttribute("aria-hidden", "true");
  expect(await icon.evaluate((node) => getComputedStyle(node, "::before").content)).toMatch(
    /^(none|normal)$/,
  );
  expect(await dot.evaluate((node) => getComputedStyle(node, "::before").content)).toBe('""');
  expect(await plain.evaluate((node) => getComputedStyle(node, "::before").content)).toMatch(
    /^(none|normal)$/,
  );
  await expect(icon.getByRole("button", { name: "Review" })).toBeVisible();
  await page.getByRole("button", { name: "Report failure" }).click();
  const form = page.locator('[data-slot="form"]');
  await expect(form.locator('[role="alert"]')).toHaveCount(1);
  await expect(form.locator('[role="alert"]')).toHaveAttribute("aria-atomic", "true");
  await expect(form.locator('[role="alert"]')).toContainText("Could not save the review.");
  await expect(page.locator("[data-meowtail-announcer]")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: "Action required" })).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  const bounds = await icon.evaluate((node) => ({
    width: node.clientWidth,
    scroll: node.scrollWidth,
  }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.width + 1);
  await page.screenshot({
    path: test.info().outputPath("alert-header-narrow.png"),
    fullPage: true,
  });
});
