import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "navigation-rail-state.fixture.tsx")],
  target: "browser",
  format: "iife",
});
test("a section reflects its live current destination and attention without mislabeling its shortcut", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const shortcut = page.locator("#shortcut");
  const destination = page.locator("#destination");
  const group = page.getByRole("group", { name: "Group" });
  await expect(group).toHaveAttribute("aria-labelledby", "group-label");
  await expect(shortcut).not.toHaveAttribute("aria-current");
  const before = await shortcut.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.evaluate(() => {
    (window as any).railCurrent.value = true;
    (window as any).railDot.value = "warning";
  });
  await expect(destination).toHaveAttribute("data-current", "");
  await expect(destination).toHaveAttribute("aria-current", "page");
  await expect(shortcut).not.toHaveAttribute("aria-current");
  await expect
    .poll(() => shortcut.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(before);
  await expect(shortcut.locator('[data-slot="navigation-rail-item-indicator"]')).toBeVisible();
  await page.evaluate(() => {
    (window as any).railCurrent.value = false;
    (window as any).railDot.value = undefined;
  });
  await expect(destination).not.toHaveAttribute("data-current", "");
  await expect(shortcut.locator('[data-slot="navigation-rail-item-indicator"]')).toBeHidden();
});
