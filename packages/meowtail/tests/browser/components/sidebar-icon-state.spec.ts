import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "sidebar-icon-state.fixture.tsx")],
  target: "browser",
  format: "iife",
});
test("a collapsed item reflects its live current destination and attention dot", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const first = page.locator("#first");
  const destination = page.locator("#destination");
  const badge = destination.locator('[data-slot="sidebar-content-menu-badge"]');
  await expect(first).not.toHaveAttribute("aria-current");
  await expect(badge).toBeHidden();
  const before = await destination.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.evaluate(() => {
    (window as any).railCurrent.value = true;
    (window as any).railAttention.value = true;
  });
  await expect(destination).toHaveAttribute("data-current", "");
  await expect(destination).toHaveAttribute("aria-current", "page");
  await expect(first).not.toHaveAttribute("aria-current");
  await expect
    .poll(() => destination.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(before);
  // The badge is a dot on the icon, and its text stays for assistive technology.
  await expect(badge).toBeVisible();
  const box = await badge.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(8);
  await expect(badge).toHaveText("Review");
  await page.evaluate(() => {
    (window as any).railCurrent.value = false;
    (window as any).railAttention.value = false;
  });
  await expect(destination).not.toHaveAttribute("data-current", "");
  await expect(badge).toBeHidden();
});
