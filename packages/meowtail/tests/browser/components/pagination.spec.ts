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

test("build runs filtering keeps the desktop toolbar fixed, shows Status badges, hides single-page pagination, and anchors multi-page last pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const tableRoot = page.locator('[data-slot="table"]').first();
  const table = page.getByRole("table", { name: "Build runs" });
  const search = page.getByRole("searchbox", { name: "Search build runs" });
  const resultSelect = page.getByRole("combobox", { name: "Filter by result" });
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  const clearButton = page.getByRole("button", { name: "Clear filters" });

  // Table is not wrapped inside an extra Card that squeezes it.
  await expect(tableRoot.locator("xpath=ancestor::*[@data-slot='card']")).toHaveCount(0);
  await expect(page.getByText("Showing 1–5 of 112 runs.")).toBeVisible();
  await expect(clearButton).toBeHidden();

  const initialSearchBox = await search.boundingBox();
  const initialSelectBox = await resultSelect.boundingBox();
  const initialNavBox = await runs.boundingBox();
  const initialTableBox = await tableRoot.boundingBox();
  expect(initialSearchBox).not.toBeNull();
  expect(initialSelectBox).not.toBeNull();
  expect(initialNavBox).not.toBeNull();
  expect(initialTableBox).not.toBeNull();

  // Search from page 3 resets to page 1 without shifting the toolbar or adding a toolbar clear button.
  await runs.getByRole("button", { name: "Page 3", exact: true }).click();
  await expect(page.getByText("Showing 11–15 of 112 runs.")).toBeVisible();
  await search.fill("#11");
  await expect(page.getByText("Showing 1–4 of 4 matching runs.")).toBeVisible();
  await expect(clearButton).toBeHidden();
  await expect(runs).toBeHidden();
  await expect(table.locator("tbody tr")).toHaveCount(4);

  const afterSearchBox = await search.boundingBox();
  const afterSelectBox = await resultSelect.boundingBox();
  expect(Math.abs(afterSearchBox!.x - initialSearchBox!.x)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(afterSearchBox!.width - initialSearchBox!.width)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(afterSelectBox!.x - initialSelectBox!.x)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(afterSelectBox!.width - initialSelectBox!.width)).toBeLessThanOrEqual(0.5);

  // Status badges distinguish failed vs passed runs.
  const firstRow = table.locator("tbody tr").first();
  await expect(firstRow.locator("td").first()).toHaveText("Nightly build #11");
  await expect(firstRow.locator('[data-slot="status"]')).toHaveAttribute("data-status", "error");
  await expect(firstRow.locator('[data-slot="status"]')).toHaveText("Failed");
  const secondRow = table.locator("tbody tr").nth(1);
  await expect(secondRow.locator("td").first()).toHaveText("Nightly build #110");
  await expect(secondRow.locator('[data-slot="status"]')).toHaveAttribute("data-status", "success");
  await expect(secondRow.locator('[data-slot="status"]')).toHaveText("Passed");

  // Single-page filtered result releases the reserved multi-page height.
  const singlePageTableBox = await tableRoot.boundingBox();
  expect(singlePageTableBox!.height).toBeLessThan(initialTableBox!.height);

  // Clearing search restores all 112 runs and pagination; filtering Failed keeps last page anchored.
  await search.fill("");
  await expect(runs).toBeVisible();
  await expect(page.getByText("Showing 1–5 of 112 runs.")).toBeVisible();
  await runs.getByRole("button", { name: "Page 23", exact: true }).click();
  await expect(page.getByText("Showing 111–112 of 112 runs.")).toBeVisible();
  const lastPageNavBox = await runs.boundingBox();
  expect(Math.abs(lastPageNavBox!.y - initialNavBox!.y)).toBeLessThanOrEqual(0.5);

  await resultSelect.selectOption("Failed");
  await expect(page.getByText("Showing 1–5 of 16 matching runs.")).toBeVisible();
  await expect(runs.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await runs.getByRole("button", { name: "Page 4", exact: true }).click();
  await expect(page.getByText("Showing 16 of 16 matching runs.")).toBeVisible();
  await expect(table.locator("tbody tr")).toHaveCount(1);
  const filteredLastNavBox = await runs.boundingBox();
  expect(Math.abs(filteredLastNavBox!.y - initialNavBox!.y)).toBeLessThanOrEqual(0.5);

  // Narrowing to a single matching run hides pagination and releases reserved height.
  await search.fill("#109");
  await expect(page.getByText("Showing 1 of 1 matching run.")).toBeVisible();
  await expect(runs).toBeHidden();
  await expect(table.locator("tbody tr")).toHaveCount(1);
});

test("no-match and empty-source states stay compact, preserve headers, and restore cleanly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const table = page.getByRole("table", { name: "Build runs" });
  const search = page.getByRole("searchbox", { name: "Search build runs" });
  const resultSelect = page.getByRole("combobox", { name: "Filter by result" });
  const runs = page.getByRole("navigation", { name: "Build run pages" });
  const filteredEmpty = page.locator('[data-slot="empty"]').filter({ hasText: "No matching runs" });
  const sourceEmpty = page.locator('[data-slot="empty"]').filter({ hasText: "No runs yet" });

  await runs.getByRole("button", { name: "Page 2", exact: true }).click();
  await resultSelect.selectOption("Failed");
  await search.fill("no-such-build-run");

  await expect(search).toHaveValue("no-such-build-run");
  await expect(resultSelect).toHaveValue("Failed");
  await expect(table.getByRole("columnheader")).toHaveText(["Run", "Result", "Duration"]);
  await expect(table.locator("tbody tr")).toHaveCount(0);
  await expect(runs).toBeHidden();
  await expect(filteredEmpty).toBeVisible();
  await expect(filteredEmpty).toHaveAttribute("data-option-empty-density", "compact");
  await expect(filteredEmpty.getByText("Try a different search or filter.")).toBeVisible();
  await expect(sourceEmpty).toBeHidden();

  const clearButtons = page.getByRole("button", { name: "Clear filters" });
  await expect(clearButtons).toHaveCount(1);
  await expect(filteredEmpty.getByRole("button", { name: "Clear filters" })).toBeVisible();
  await clearButtons.click();

  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(resultSelect).toHaveValue("all");
  await expect(page.getByText("Showing 1–5 of 112 runs.")).toBeVisible();
  await expect(runs).toBeVisible();
  await expect(runs.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(filteredEmpty).toBeHidden();

  // Distinguish source-empty from filtered no-match and disable filter controls while source is empty.
  const sourceData = page.getByRole("radiogroup", { name: "Source data" });
  await search.fill("zzz");
  await expect(filteredEmpty).toBeVisible();
  await sourceData.getByRole("radio", { name: "Empty" }).check();
  await expect(sourceEmpty).toBeVisible();
  await expect(sourceEmpty).toHaveAttribute("data-option-empty-density", "compact");
  await expect(sourceEmpty.getByText("Completed builds appear here.")).toBeVisible();
  await expect(filteredEmpty).toBeHidden();
  await expect(clearButtons).toBeHidden();
  await expect(search).toBeDisabled();
  await expect(resultSelect).toBeDisabled();
  await expect(table.getByRole("columnheader")).toHaveText(["Run", "Result", "Duration"]);
  await expect(runs).toBeHidden();

  await sourceData.getByRole("radio", { name: "Loaded" }).check();
  await expect(search).toBeEnabled();
  await expect(resultSelect).toBeEnabled();
  await expect(search).toHaveValue("zzz");
  await expect(sourceEmpty).toBeHidden();
  await expect(filteredEmpty).toBeVisible();
});

test("on a 360px viewport, filtering and clearing reset horizontal scroll while paging preserves it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/canvas.html?story=pagination");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const tableRoot = page.locator('[data-slot="table"]').first();
  const scroller = tableRoot.locator('[data-slot="table-scroller"]');
  const search = page.getByRole("searchbox", { name: "Search build runs" });
  const resultSelect = page.getByRole("combobox", { name: "Filter by result" });
  const runs = page.getByRole("navigation", { name: "Build run pages" });

  await expect(tableRoot.locator("xpath=ancestor::*[@data-slot='card']")).toHaveCount(0);
  const maxScroll = await scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(maxScroll).toBeGreaterThan(0);

  // Scroll right; normal page turns must preserve horizontal scroll.
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  const scrolledLeft = await scroller.evaluate((el) => el.scrollLeft);
  expect(scrolledLeft).toBeGreaterThan(0);

  await runs.getByRole("button", { name: "Next" }).click();
  await expect(runs.getByText("Page 2 of 23")).toBeVisible();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(scrolledLeft);

  await runs.getByRole("button", { name: "Next" }).click();
  await expect(runs.getByText("Page 3 of 23")).toBeVisible();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(scrolledLeft);

  // Searching "#11" resets horizontal scroll so the build identifier is visible and hides single-page pagination.
  await search.fill("#11");
  await expect(page.getByText("Showing 1–4 of 4 matching runs.")).toBeVisible();
  await expect(runs).toBeHidden();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);
  const scrollerBox = await scroller.boundingBox();
  const build11Box = await page
    .getByRole("cell", { name: "Nightly build #11", exact: true })
    .boundingBox();
  expect(scrollerBox).not.toBeNull();
  expect(build11Box).not.toBeNull();
  expect(build11Box!.x).toBeGreaterThanOrEqual(scrollerBox!.x - 1);
  expect(build11Box!.x + build11Box!.width).toBeLessThanOrEqual(
    scrollerBox!.x + scrollerBox!.width + 1,
  );

  // Changing result filter resets horizontal scroll.
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await resultSelect.selectOption("Failed");
  await expect(page.getByText("Showing 1 of 1 matching run.")).toBeVisible();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);

  // Clearing filters from the empty state resets horizontal scroll and restores pagination.
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await search.fill("no-such-run");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(runs).toBeVisible();
  await expect(runs.getByText("Page 1 of 23")).toBeVisible();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);
});
