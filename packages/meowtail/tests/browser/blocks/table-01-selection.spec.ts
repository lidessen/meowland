import { expect, test } from "@playwright/test";
import { blockStoryId } from "../../../blocks/catalog";

const storyUrl = `/canvas.html?story=${blockStoryId("table-01")}&embedded=1`;
const selectPageLabel = "Select or deselect all customers on this page";
const clearSelectionLabel = "Clear selection on all pages";

test("CustomersTable keeps selections across pages, scopes bulk feedback, and clears all with focus recovery", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(storyUrl);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const table = page.getByRole("table", { name: "Customers" });
  const pagination = page.getByRole("navigation", { name: "Customer pages" });
  const summary = page.locator('[data-slot="text"][role="status"]');
  const notice = page.locator('[data-slot="text"][aria-live="polite"]');
  const headerSelect = table.getByRole("checkbox", { name: selectPageLabel });
  const sendReminder = page.getByRole("button", { name: "Send reminder" });
  const suspend = page.getByRole("button", { name: "Suspend" });
  const clearSelection = page.getByRole("button", { name: clearSelectionLabel });

  await expect(headerSelect).toBeVisible();
  await expect(clearSelection).toBeVisible();
  await expect(clearSelection).toBeDisabled();
  await expect(sendReminder).toBeDisabled();
  await expect(suspend).toBeDisabled();
  await expect(notice).toBeHidden();

  // One row on page 1 plus the five rows on page 2 is six selected customers.
  await table.getByRole("checkbox", { name: "Select Aiko Tanaka" }).check();
  await expect(summary).toHaveText("1 of 14 selected");
  await pagination.getByRole("button", { name: "Page 2", exact: true }).click();
  await expect(summary).toHaveText("1 of 14 selected · 1 on another page");
  await expect(headerSelect).not.toBeChecked();

  await headerSelect.check();
  await expect(table.locator("tbody input[type=checkbox]:checked")).toHaveCount(5);
  await expect(summary).toHaveText("6 of 14 selected · 1 on another page");

  // Bulk actions preview their scope without clearing selection or contacting a backend.
  await sendReminder.click();
  await expect(summary).toHaveText("6 of 14 selected · 1 on another page");
  await expect(notice).toHaveText(
    "Send reminder would apply to 6 selected customers, including 1 on another page. No requests were sent.",
  );
  await suspend.click();
  await expect(summary).toHaveText("6 of 14 selected · 1 on another page");
  await expect(notice).toHaveText(
    "Suspend would apply to 6 selected customers, including 1 on another page. No requests were sent.",
  );
  await expect(clearSelection).toBeVisible();
  await expect(clearSelection).toBeEnabled();

  // Unchecking the page checkbox clears only page 2 and keeps the page 1 selection.
  await headerSelect.uncheck();
  await expect(table.locator("tbody input[type=checkbox]:checked")).toHaveCount(0);
  await expect(summary).toHaveText("1 of 14 selected · 1 on another page");
  await expect(notice).toBeHidden();
  await pagination.getByRole("button", { name: "Page 1", exact: true }).click();
  await expect(table.getByRole("checkbox", { name: "Select Aiko Tanaka" })).toBeChecked();

  // Clear selection removes every page's selection and moves focus to the page checkbox.
  await pagination.getByRole("button", { name: "Page 2", exact: true }).click();
  await headerSelect.check();
  await expect(summary).toHaveText("6 of 14 selected · 1 on another page");
  await clearSelection.click();
  await expect(summary).toHaveText("14 customers");
  await expect(table.locator("tbody input[type=checkbox]:checked")).toHaveCount(0);
  await expect(clearSelection).toBeVisible();
  await expect(clearSelection).toBeDisabled();
  await expect(sendReminder).toBeDisabled();
  await expect(suspend).toBeDisabled();
  await expect(headerSelect).toBeFocused();
  await pagination.getByRole("button", { name: "Page 1", exact: true }).click();
  await expect(table.getByRole("checkbox", { name: "Select Aiko Tanaka" })).not.toBeChecked();

  expect(problems).toEqual([]);
});

test("CustomersTable keeps selected IDs through sorting and clears selection when filters change", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(storyUrl);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const table = page.getByRole("table", { name: "Customers" });
  const pagination = page.getByRole("navigation", { name: "Customer pages" });
  const summary = page.locator('[data-slot="text"][role="status"]');
  const statusSelect = page.getByRole("combobox", { name: "Filter by status" });
  const clearSelection = page.getByRole("button", { name: clearSelectionLabel });

  await table.getByRole("checkbox", { name: "Select Aiko Tanaka" }).check();
  await pagination.getByRole("button", { name: "Page 2", exact: true }).click();
  await table.getByRole("checkbox", { name: "Select Kenji Watanabe" }).check();
  await expect(summary).toHaveText("2 of 14 selected · 1 on another page");

  // Sorting resets to page 1 but the same stable IDs stay selected across pages.
  await table.getByRole("columnheader", { name: "Name" }).getByRole("button").click();
  await expect(pagination.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(summary).toHaveText("2 of 14 selected · 2 on other pages");
  await pagination.getByRole("button", { name: "Page 2", exact: true }).click();
  await expect(table.getByRole("checkbox", { name: "Select Kenji Watanabe" })).toBeChecked();
  await pagination.getByRole("button", { name: "Page 3", exact: true }).click();
  await expect(table.getByRole("checkbox", { name: "Select Aiko Tanaka" })).toBeChecked();

  // Filtering clears the whole cross-page selection and returns to page 1.
  await statusSelect.selectOption("Active");
  await expect(summary).toHaveText("9 customers");
  await expect(clearSelection).toBeVisible();
  await expect(clearSelection).toBeDisabled();
  await expect(table.locator("tbody input[type=checkbox]:checked")).toHaveCount(0);
  await expect(pagination.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(table.locator("tbody tr")).toHaveCount(5);

  await statusSelect.selectOption("all");
  await expect(summary).toHaveText("14 customers");
  await expect(table.locator("tbody input[type=checkbox]:checked")).toHaveCount(0);
  await expect(table.getByRole("checkbox", { name: selectPageLabel })).not.toBeChecked();

  expect(problems).toEqual([]);
});

test("CustomersTable cross-page selection controls stay inside a 360px viewport", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  const viewportWidth = 360;
  await page.setViewportSize({ width: viewportWidth, height: 800 });
  await page.goto(storyUrl);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const table = page.getByRole("table", { name: "Customers" });
  const pagination = page.getByRole("navigation", { name: "Customer pages" });
  const summary = page.locator('[data-slot="text"][role="status"]');
  const headerSelect = table.getByRole("checkbox", { name: selectPageLabel });
  const clearSelection = page.getByRole("button", { name: clearSelectionLabel });
  const sendReminder = page.getByRole("button", { name: "Send reminder" });
  const suspend = page.getByRole("button", { name: "Suspend" });

  const firstRow = table.locator("tbody tr").first();
  const initialFirstRowY = (await firstRow.boundingBox())!.y;
  const firstRowCheckbox = table.getByRole("checkbox", { name: "Select Aiko Tanaka" });

  await firstRowCheckbox.check();
  await expect(summary).toHaveText("1 of 14 selected");
  expect((await firstRow.boundingBox())!.y).toBe(initialFirstRowY);
  await firstRowCheckbox.uncheck();
  await expect(summary).toHaveText("14 customers");
  expect((await firstRow.boundingBox())!.y).toBe(initialFirstRowY);
  await firstRowCheckbox.check();
  await pagination.getByRole("button", { name: "Next", exact: true }).click();
  await expect(pagination.getByText("Page 2 of 3")).toBeVisible();
  await headerSelect.check();
  await expect(summary).toHaveText("6 of 14 selected · 1 on another page");
  await expect(clearSelection).toBeVisible();
  await expect(clearSelection).toBeEnabled();

  const overflow = await page.evaluate(() => {
    const frame = document.querySelector<HTMLElement>("[data-block-frame]");
    return {
      page: document.documentElement.scrollWidth - innerWidth,
      frame: frame ? frame.scrollWidth - frame.clientWidth : 0,
    };
  });
  expect(overflow.page).toBeLessThanOrEqual(1);
  expect(overflow.frame).toBeLessThanOrEqual(1);
  for (const control of [summary, sendReminder, suspend, clearSelection]) {
    const box = (await control.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth);
  }

  await clearSelection.click();
  await expect(summary).toHaveText("14 customers");
  await expect(headerSelect).toBeFocused();

  expect(problems).toEqual([]);
});
