import { expect, test } from "@playwright/test";

test("work statuses retain their facts and state-specific tint in the real theme", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=status");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const badge = (status: string) =>
    page.locator(`[data-slot="status"][data-status="${status}"]`).first();
  for (const status of ["running", "waiting", "returned", "error", "unknown"]) {
    await expect(badge(status)).toBeVisible();
    await expect(badge(status).locator('[data-slot="status-dot"]')).toHaveAttribute(
      "data-status",
      status,
    );
  }
  const tint = (status: string) =>
    badge(status).evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(await tint("error")).not.toBe(await tint("unknown"));
  expect(await tint("waiting")).not.toBe(await tint("unknown"));
  expect(await tint("running")).not.toBe(await tint("unknown"));
  await page.goto("/canvas.html?story=work-card");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const returned = page.locator('[data-slot="work-card"][data-status="returned"]').first();
  await expect(returned).toContainText("Backend returned · awaiting a public reply");
  await expect(returned.locator('[data-slot="status-dot"]')).toHaveAttribute(
    "data-status",
    "returned",
  );
  await returned.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Opened: release notes").first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 800 });
  const card = page.locator('[data-slot="work-card"]').first();
  const box = await card.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: test.info().outputPath("work-card-narrow.png") });
});
