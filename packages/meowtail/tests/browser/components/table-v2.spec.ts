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
