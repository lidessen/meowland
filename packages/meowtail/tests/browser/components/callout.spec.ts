import { expect, test } from "@playwright/test";

test("rounded callouts distinguish tones by fill without a leading stripe", async ({ page }) => {
  await page.goto("/canvas.html?story=callout");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const notes = page.locator('[data-slot="callout"]');
  await expect(notes).toHaveCount(4);
  const fills = new Set<string>();
  for (const note of await notes.all()) {
    await expect(note).toHaveCSS("border-inline-start-width", "0px");
    fills.add(await note.evaluate((element) => getComputedStyle(element).backgroundColor));
  }
  expect(fills.size).toBe(4);
  expect(fills.has("rgba(0, 0, 0, 0)")).toBe(false);
});
