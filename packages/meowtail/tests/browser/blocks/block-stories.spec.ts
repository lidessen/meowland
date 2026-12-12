import { expect, test } from "@playwright/test";
import { blockStoryId, blocks } from "../../../blocks/catalog";

const widths = [390, 768, 1280] as const;

test("rule actions and trailing controls use the same theme inset", async ({ page }) => {
  for (const theme of ["journal", "ottr"]) {
    await page.goto(`/canvas.html?story=${blockStoryId("table-03")}&view=1&theme=${theme}`);
    const rule = page.getByRole("group", { name: "rate-limit-guard", exact: true });
    const button = rule.getByRole("button");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    const inset = await rule.evaluate((row) => {
      const style = getComputedStyle(row);
      return style.getPropertyValue("--ui-space-inset-inline").trim();
    });
    expect(inset).toBeTruthy();
    await expect(button).toHaveCSS("padding-inline-start", inset);
    await expect(rule).toHaveCSS("padding-inline-end", inset);
  }
});

test("request selection shares the group edge and keyboard focus stays inside it", async ({
  page,
}) => {
  await page.goto(`/canvas.html?story=${blockStoryId("list-detail-05")}&embedded=1`);
  const rows = page.getByRole("group", { name: "Captured requests" }).getByRole("button");
  const middle = rows.nth(1);
  await expect(middle).toHaveAttribute("aria-pressed", "true");
  // The group clips the outside corners. A middle row has no exposed corner of its own.
  expect(await middle.evaluate((el) => parseFloat(getComputedStyle(el).borderRadius))).toBe(0);
  await rows.first().click();
  await page.keyboard.press("Tab");
  await expect(middle).toBeFocused();
  await expect(rows.first()).toHaveAttribute("aria-pressed", "true");
  const ring = await middle.evaluate((el) => {
    const style = getComputedStyle(el);
    return { width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset) };
  });
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.width + ring.offset).toBeLessThanOrEqual(0);
  await page.keyboard.press("Enter");
  await expect(middle).toHaveAttribute("aria-pressed", "true");
});

for (const block of blocks) {
  test(`${block.name} fits at 390, 768 and 1280 without overflow or console errors`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    for (const width of widths) {
      await page.setViewportSize({ width, height: Math.min(block.height, 900) });
      await page.goto(`/canvas.html?story=${blockStoryId(block.name)}&embedded=1`);
      await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
      await expect(page.locator("[data-block-frame]")).toBeVisible();
      const overflow = await page.evaluate(() => {
        const frame = document.querySelector<HTMLElement>("[data-block-frame]")!;
        return {
          page: document.documentElement.scrollWidth - innerWidth,
          frame: frame.scrollWidth - frame.clientWidth,
        };
      });
      expect(overflow.page, `${block.name} page overflow at ${width}`).toBeLessThanOrEqual(1);
      expect(overflow.frame, `${block.name} frame overflow at ${width}`).toBeLessThanOrEqual(1);
    }
    expect(problems).toEqual([]);
  });
}
