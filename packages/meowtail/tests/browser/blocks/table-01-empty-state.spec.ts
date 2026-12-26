import { expect, test } from "@playwright/test";
import { blockStoryId } from "../../../blocks/catalog";

const storyUrl = `/canvas.html?story=${blockStoryId("table-01")}&embedded=1`;

test("CustomersTable filters, clears to page 1 with focus, hides single-page pagination, and preserves sorting", async ({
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

  const search = page.getByRole("searchbox", { name: "Search customers" });
  const statusSelect = page.getByRole("combobox", { name: "Filter by status" });
  const table = page.getByRole("table", { name: "Customers" });
  const scroller = page.locator('[data-slot="table-scroller"]');
  const pagination = page.getByRole("navigation", { name: "Customer pages" });
  const summary = page.locator('[data-slot="text"][role="status"]');
  const sendReminder = page.getByRole("button", { name: "Send reminder" });
  const suspend = page.getByRole("button", { name: "Suspend" });
  const clearButtons = page.getByRole("button", { name: "Clear filters" });
  const filterEmpty = page.locator('[data-slot="empty"]').filter({
    hasText: "No matching customers",
  });

  // Initial state: single card edge (no nested card), header + controls + pagination visible.
  await expect(table.getByRole("columnheader", { name: "Name" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Plan" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Status" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Joined" })).toBeVisible();
  await expect(search).toBeVisible();
  await expect(statusSelect).toBeVisible();
  await expect(scroller).toHaveCSS("border-inline-start-width", "0px");
  await expect(scroller).toHaveCSS("box-shadow", "none");
  await expect(table.locator("tbody tr")).toHaveCount(5);
  await expect(summary).toHaveText("14 customers");
  await expect(pagination).toBeVisible();
  await expect(pagination.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(clearButtons).toHaveCount(0);
  await expect(sendReminder).toBeDisabled();
  await expect(suspend).toBeDisabled();

  // Select a row and move to page 2, then filter to a single-page status.
  await table.getByRole("checkbox", { name: "Select Aiko Tanaka" }).check();
  await expect(summary).toHaveText("1 of 14 selected");
  await expect(sendReminder).toBeEnabled();
  await expect(suspend).toBeEnabled();
  await pagination.getByRole("button", { name: "Page 2", exact: true }).click();
  await expect(pagination.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await statusSelect.selectOption("Invited");
  await expect(table.locator("tbody tr")).toHaveCount(3);
  await expect(summary).toHaveText("3 customers");
  await expect(pagination).toBeHidden();
  await expect(sendReminder).toBeDisabled();
  await expect(suspend).toBeDisabled();

  // Singular grammar for a single match.
  await statusSelect.selectOption("all");
  await search.fill("Priya");
  await expect(table.locator("tbody tr")).toHaveCount(1);
  await expect(summary).toHaveText("1 customer");
  await expect(pagination).toBeHidden();

  // Zero matches with both filters active: hide bulk actions + count line, keep header/inputs visible, and show one compact Empty.
  await statusSelect.selectOption("Invited");
  await search.fill("no-such-customer");
  await expect(table.getByRole("columnheader", { name: "Name" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Joined" })).toBeVisible();
  await expect(search).toBeVisible();
  await expect(statusSelect).toBeVisible();
  await expect(table.locator("tbody tr")).toHaveCount(0);
  await expect(summary).toBeHidden();
  await expect(pagination).toBeHidden();
  await expect(sendReminder).toBeHidden();
  await expect(suspend).toBeHidden();

  await expect(page.locator('[data-slot="empty"]:visible')).toHaveCount(1);
  await expect(filterEmpty).toBeVisible();
  await expect(filterEmpty).toContainText("Try another name or status.");
  await expect(filterEmpty).toHaveAttribute("data-option-empty-density", "compact");
  await expect(page.getByText("No customers yet")).toBeHidden();
  await expect(clearButtons).toHaveCount(1);

  // Clear filters clears both inputs, restores page 1, count, bulk buttons, and returns focus to the search input.
  await clearButtons.click();
  await expect(search).toHaveValue("");
  await expect(statusSelect).toHaveValue("all");
  await expect(search).toBeFocused();
  await expect(table.locator("tbody tr")).toHaveCount(5);
  await expect(summary).toBeVisible();
  await expect(summary).toHaveText("14 customers");
  await expect(sendReminder).toBeVisible();
  await expect(sendReminder).toBeDisabled();
  await expect(suspend).toBeVisible();
  await expect(suspend).toBeDisabled();
  await expect(pagination).toBeVisible();
  await expect(pagination.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(filterEmpty).toBeHidden();

  // Sorting still works after filtering and clearing.
  const planHeader = table.getByRole("columnheader", { name: "Plan" });
  await planHeader.getByRole("button").click();
  await expect(planHeader).toHaveAttribute("aria-sort", "ascending");
  await expect(table.locator("tbody tr").first().locator("td").nth(2)).toHaveText("Business");
  await planHeader.getByRole("button").click();
  await expect(planHeader).toHaveAttribute("aria-sort", "descending");
  await expect(table.locator("tbody tr").first().locator("td").nth(2)).toHaveText("Team");

  expect(problems).toEqual([]);
});

test("CustomersTable keeps the empty state visible and resets horizontal scroll on a narrow viewport", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  const viewportWidth = 390;
  await page.setViewportSize({ width: viewportWidth, height: 844 });
  await page.goto(storyUrl);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const search = page.getByRole("searchbox", { name: "Search customers" });
  const statusSelect = page.getByRole("combobox", { name: "Filter by status" });
  const table = page.getByRole("table", { name: "Customers" });
  const scroller = page.locator('[data-slot="table-scroller"]');
  const filterEmpty = page.locator('[data-slot="empty"]').filter({
    hasText: "No matching customers",
  });
  const clearButton = page.getByRole("button", { name: "Clear filters" });

  // Scroll horizontally to the end before triggering zero matches.
  expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);

  await search.fill("no-such-customer");
  await expect(filterEmpty).toBeVisible();
  await expect(clearButton).toBeVisible();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);

  const emptyBox = (await filterEmpty.boundingBox())!;
  const clearBox = (await clearButton.boundingBox())!;
  expect(emptyBox.x).toBeGreaterThanOrEqual(0);
  expect(emptyBox.x + emptyBox.width).toBeLessThanOrEqual(viewportWidth);
  expect(clearBox.x).toBeGreaterThanOrEqual(0);
  expect(clearBox.x + clearBox.width).toBeLessThanOrEqual(viewportWidth);

  // Even if the header scroller is scrolled right while empty, Empty and Clear filters stay on screen.
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  const clearAfterScroll = (await clearButton.boundingBox())!;
  expect(clearAfterScroll.x).toBeGreaterThanOrEqual(0);
  expect(clearAfterScroll.x + clearAfterScroll.width).toBeLessThanOrEqual(viewportWidth);

  // Clicking Clear filters restores scrollLeft to 0 so the first column is visible again.
  await clearButton.click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);
  const scrollerBox = (await scroller.boundingBox())!;
  const nameHeaderBox = (await table.getByRole("columnheader", { name: "Name" }).boundingBox())!;
  expect(nameHeaderBox.x).toBeGreaterThanOrEqual(scrollerBox.x - 1);
  expect(nameHeaderBox.x).toBeLessThan(scrollerBox.x + scrollerBox.width);

  // Filtering populated rows after scrolling right also snaps back to the first column.
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await statusSelect.selectOption("Active");
  await expect(table.locator("tbody tr")).toHaveCount(5);
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);

  expect(problems).toEqual([]);
});
