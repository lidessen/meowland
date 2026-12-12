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

test("request highlights leave both edges clickable and keep keyboard focus inside", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/canvas.html?story=${blockStoryId("list-detail-05")}&embedded=1`);
  const rows = page.getByRole("group", { name: "Captured requests" }).getByRole("button");
  const middle = rows.nth(1);
  await expect(middle).toHaveAttribute("aria-pressed", "true");
  // Only the highlight is rounded. The button still occupies the full row.
  expect(await middle.evaluate((el) => parseFloat(getComputedStyle(el).borderRadius))).toBe(0);
  const paint = await middle.evaluate((el) => {
    const style = getComputedStyle(el, "::before");
    return {
      start: parseFloat(style.insetInlineStart),
      end: parseFloat(style.insetInlineEnd),
      radius: parseFloat(style.borderRadius),
      color: style.backgroundColor,
    };
  });
  expect(paint.start).toBeGreaterThan(0);
  expect(paint.end).toBe(paint.start);
  expect(paint.radius).toBeGreaterThan(0);
  await expect(middle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await middle.hover();
  expect(await middle.evaluate((el) => getComputedStyle(el, "::before").backgroundColor)).toBe(
    paint.color,
  );
  await rows.first().click({ position: { x: paint.start / 2, y: 12 } });
  await page.keyboard.press("Tab");
  await expect(middle).toBeFocused();
  await expect(rows.first()).toHaveAttribute("aria-pressed", "true");
  const ring = await middle.evaluate((el) => {
    const style = getComputedStyle(el, "::before");
    return { width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset) };
  });
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.width + ring.offset).toBeLessThanOrEqual(0);
  await page.keyboard.press("Enter");
  await expect(middle).toHaveAttribute("aria-pressed", "true");
  const width = await middle.evaluate((el) => el.clientWidth);
  await rows.last().click({ position: { x: width - paint.end / 2, y: 12 } });
  await expect(rows.last()).toHaveAttribute("aria-pressed", "true");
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
