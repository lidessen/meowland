import { expect, test } from "@playwright/test";

test("Table can veto mixed selection and sort, then accept delayed controlled changes", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=table-change-requests");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const table = page.getByRole("table", { name: "Request files" });
  const all = table.getByRole("checkbox", { name: "Select all rows" });
  const alpha = table.getByRole("checkbox", { name: "Select alpha.md" });
  const locked = table.getByRole("checkbox", { name: "Select secrets.env" });
  const sort = table.getByRole("button", { name: "Name", exact: true });
  expect(await all.evaluate((node: HTMLInputElement) => node.indeterminate)).toBe(true);
  await all.click();
  await expect(page.locator("#table-selection-event")).toHaveText("select-all-press:mouse");
  expect(await all.evaluate((node: HTMLInputElement) => node.indeterminate)).toBe(true);
  await expect(alpha).toBeChecked();
  await expect(locked).toBeDisabled();
  await sort.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#table-sort-event")).toHaveText("sort-press:keyboard");
  await expect(sort.locator("xpath=ancestor::th")).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("button", { name: "Allow changes" }).click();
  await all.click();
  await expect(all).toBeChecked();
  await expect(locked).not.toBeChecked();
  await alpha.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#table-selection-event")).toHaveText("row-press:keyboard");
  await expect(alpha).not.toBeChecked();
  expect(await all.evaluate((node: HTMLInputElement) => node.indeterminate)).toBe(true);
  await sort.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#table-sort-event")).toHaveText("sort-press:keyboard");
  await expect(sort.locator("xpath=ancestor::th")).toHaveAttribute("aria-sort", "descending");
});

test("the stacked table keeps cells, labels and no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 });
  await page.goto("/canvas.html?story=table-stack&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const table = page.getByRole("table", { name: "Workspace files" });
  await expect(table).toBeVisible();
  await table.getByRole("checkbox", { name: "Select alpha.md" }).focus();
  await page.setViewportSize({ width: 375, height: 700 });
  // Below the columns' combined minimum the same DOM reflows into labeled rows.
  await expect(page.locator('[data-slot="table"][data-narrow="true"]')).toHaveCount(1);
  await expect(table).toBeVisible();
  const row = table.locator("tbody tr").filter({ hasText: "alpha.md" });
  await expect(row.getByRole("checkbox", { name: "Select alpha.md" })).toBeFocused();
  for (const label of ["Name", "Kind", "Size"]) {
    const cell = row.locator(`td[data-label="${label}"]`);
    await expect(cell).toHaveCSS("display", "grid");
  }
  await row.locator(`td[data-label="Kind"]`).evaluate((cell) => {
    cell.textContent = "Global cross-region replication and data transfer";
  });
  expect(
    await row
      .locator(`td[data-label="Kind"]`)
      .evaluate((cell) => getComputedStyle(cell, "::before").height),
  ).toBe(
    await row
      .locator(`td[data-label="Size"]`)
      .evaluate((cell) => getComputedStyle(cell, "::before").height),
  );
  const scroller = page.locator('[data-slot="table-scroller"]');
  expect(await scroller.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    await scroller.evaluate((el) => el.clientWidth),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // Back to the wide layout, nothing was remounted or lost.
  await page.setViewportSize({ width: 960, height: 700 });
  await expect(page.locator('[data-slot="table"][data-narrow="true"]')).toHaveCount(0);
  await expect(row.getByRole("checkbox", { name: "Select alpha.md" })).toBeFocused();
  await expect(table.getByRole("columnheader", { name: "Kind" })).toBeVisible();
});
