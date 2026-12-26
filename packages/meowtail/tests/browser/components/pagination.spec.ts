import { expect, test } from "@playwright/test";

test("pagination keeps focus through a boundary and while the host loads", async ({ page }) => {
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const runs = page.getByRole("navigation", { name: "Build run pages" });
  await expect(runs.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await runs.getByRole("button", { name: "Page 23", exact: true }).click();
  await expect(page.getByText("Showing 111–112 of 112 runs.")).toBeVisible();
  // Reaching the last page leaves Next focused but inert instead of dropping focus to the body.
  const next = runs.getByRole("button", { name: "Next" });
  await runs.getByRole("button", { name: "Page 22", exact: true }).click();
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(runs.getByRole("button", { name: "Page 23", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );

  const activity = page.getByRole("navigation", { name: "Activity pages" });
  const activityNext = activity.getByRole("button", { name: "Next" });
  await expect(activity.getByText("Page 1")).toBeVisible();
  await activityNext.press("Enter");
  await expect(activity).toHaveAttribute("aria-busy", "true");
  await expect(activityNext).toBeFocused();
  await expect(activity).not.toHaveAttribute("aria-busy", "true");
  await expect(activity.getByText("Page 2")).toBeVisible();
  await activityNext.click();
  await expect(activity.getByText("Page 3")).toBeVisible();
  await expect(activityNext).toHaveAttribute("aria-disabled", "true");
});

test("pagination controls sit on the control ladder and the current page is marked", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  const heights = await runs
    .getByRole("button")
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));
  expect(new Set(heights)).toEqual(new Set([36]));
  const current = runs.getByRole("button", { name: "Page 1", exact: true });
  const other = runs.getByRole("button", { name: "Page 2", exact: true });
  const background = (element: Element) => getComputedStyle(element).backgroundColor;
  expect(await current.evaluate(background)).not.toBe(await other.evaluate(background));
});

test("a narrow bar shows the page fact instead of wrapping the numbered pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  await expect(runs.getByRole("list")).toBeHidden();
  await expect(runs.getByText("Page 1 of 23")).toBeVisible();
  const previous = await runs.getByRole("button", { name: "Previous" }).boundingBox();
  const next = await runs.getByRole("button", { name: "Next" }).boundingBox();
  expect(previous!.y).toBe(next!.y);
  await runs.getByRole("button", { name: "Next" }).click();
  await expect(runs.getByText("Page 2 of 23")).toBeVisible();
});

test("Next stays horizontally anchored under fixed-coordinate clicks across gaps and digit counts", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  const next = runs.getByRole("button", { name: "Next" });
  const initial = await next.boundingBox();
  expect(initial).not.toBeNull();
  const pointerX = initial!.x + 4;
  const pointerY = initial!.y + initial!.height / 2;

  // Cross 1-gap -> 2-gap -> 2-digit window -> last page using the same pointer coordinates.
  await runs.getByRole("button", { name: "Page 4", exact: true }).click();
  for (let expected = 5; expected <= 23; expected++) {
    await page.mouse.click(pointerX, pointerY);
    await expect(
      runs.getByRole("button", { name: `Page ${expected}`, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    const box = await next.boundingBox();
    expect(Math.abs(box!.x - initial!.x)).toBeLessThanOrEqual(0.5);
    expect(box!.y).toBe(initial!.y);
  }
  const last = await next.boundingBox();
  expect(Math.abs(last!.x - initial!.x)).toBeLessThanOrEqual(0.5);
  expect(last!.y).toBe(initial!.y);

  // Returning to the previous full page keeps Next anchored at the same coordinates.
  await runs.getByRole("button", { name: "Previous" }).click();
  await expect(runs.getByRole("button", { name: "Page 22", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const back = await next.boundingBox();
  expect(Math.abs(back!.x - initial!.x)).toBeLessThanOrEqual(0.5);
  expect(back!.y).toBe(initial!.y);
});

test("a 600px bar still shows numbered pages for 23 pages without wrapping Next", async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  await expect(runs.getByRole("list")).toBeVisible();
  const previousBox = await runs.getByRole("button", { name: "Previous" }).boundingBox();
  const nextBox = await runs.getByRole("button", { name: "Next" }).boundingBox();
  expect(previousBox!.y).toBe(nextBox!.y);
  const overflow = await runs.evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("a 340px bar hides button text visually while keeping accessible names and one row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  await expect(runs.getByRole("list")).toBeHidden();
  await expect(runs.getByText("Page 1 of 23")).toBeVisible();

  const previous = runs.getByRole("button", { name: "Previous" });
  const next = runs.getByRole("button", { name: "Next" });
  const previousBox = await previous.boundingBox();
  const nextBox = await next.boundingBox();
  expect(previousBox!.y).toBe(nextBox!.y);
  expect(previousBox!.width).toBe(36);
  expect(nextBox!.width).toBe(36);
  const overflow = await runs.evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("unknown-total status reserves a stable centered slot at wide width", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const activity = page.getByRole("navigation", { name: "Activity pages" });
  const status = activity.locator('[data-slot="pagination-status"]');
  const metrics = await status.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      minWidth: parseFloat(style.minWidth),
      textAlign: style.textAlign,
      width: node.getBoundingClientRect().width,
    };
  });
  expect(metrics.minWidth).toBeGreaterThan(0);
  expect(metrics.textAlign).toBe("center");
  expect(metrics.width).toBeGreaterThanOrEqual(metrics.minWidth - 0.5);
});
