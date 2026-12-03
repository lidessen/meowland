import { expect, test } from "@playwright/test";

test("a focused page centers its column on the block axis and never clips a tall one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/canvas.html?story=page-focused&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const pages = page.locator('[data-slot="page"][data-option-page-align="center"]');
  await expect(pages).toHaveCount(2);

  const short = pages.nth(0);
  const body = page.locator('[data-slot="page-frame-body"]').nth(0);
  const gap = await short.evaluate(
    (element, frame) => {
      const column = element
        .querySelector<HTMLElement>('[data-slot="container"]')!
        .getBoundingClientRect();
      const space = (frame as HTMLElement).getBoundingClientRect();
      return {
        above: column.top - space.top,
        below: space.bottom - column.bottom,
      };
    },
    await body.elementHandle(),
  );
  expect(Math.abs(gap.above - gap.below)).toBeLessThanOrEqual(2);
  expect(gap.above).toBeGreaterThan(8);

  const tall = pages.nth(1);
  const tallBody = page.locator('[data-slot="page-frame-body"]').nth(1);
  const measure = await tallBody.evaluate((element) => ({
    overflows: element.scrollHeight > element.clientHeight,
    top:
      element.querySelector('[data-slot="container"]')!.getBoundingClientRect().top -
      element.getBoundingClientRect().top,
  }));
  expect(measure.overflows).toBe(true);
  // The column starts at the top edge of the scroll area, so nothing sits above the origin.
  expect(measure.top).toBeGreaterThanOrEqual(0);
  await tallBody.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(tall.getByText("Line 14")).toBeInViewport();
});

test("the default page keeps its column at the start", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/canvas.html?story=page&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await expect(page.locator('[data-slot="page"]').first()).toHaveAttribute(
    "data-option-page-align",
    "start",
  );
});
