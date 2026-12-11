import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/canvas.html?story=calendar-todo");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
});

test("keyboard date selection updates the planner without moving focus out of Calendar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const calendar = page.getByRole("grid");
  const feb28 = calendar.getByRole("gridcell", { name: "Wednesday, February 28, 2024" });
  const feb29 = calendar.getByRole("gridcell", { name: "Thursday, February 29, 2024" });
  const march1 = calendar.getByRole("gridcell", { name: "Friday, March 1, 2024" });
  const planner = page.getByRole("region", { name: "Selected date" });

  await expect(planner.getByText("Sprint planning")).toBeVisible();
  await expect(planner.getByRole("checkbox", { name: "Send the sprint agenda" })).toBeVisible();
  await expect(calendar.locator("[tabindex='0']")).toHaveCount(1);
  await page.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(feb28).toBeFocused();

  await page.keyboard.press("ArrowRight");
  await expect(feb29).toBeFocused();
  await expect(feb28).toHaveAttribute("aria-selected", "true");
  await expect(planner.getByText("Sprint planning")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(feb29).toBeFocused();
  await expect(feb29).toHaveAttribute("aria-selected", "true");
  await expect(planner.getByText("Design review")).toBeVisible();
  await expect(planner.getByText("No tasks for this date")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(calendar).toHaveAccessibleName("March 2024");
  await expect(march1).toBeFocused();
  await page.keyboard.press("Space");
  await expect(march1).toBeFocused();
  await expect(march1).toHaveAttribute("aria-selected", "true");
  await expect(calendar.locator("[tabindex='0']")).toHaveCount(1);
  await expect(planner.getByRole("heading", { name: "2024-03-01" })).toBeVisible();
  await expect(planner.getByText("No events for this date.")).toBeVisible();
  await expect(planner.getByText("No tasks for this date")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(planner.getByRole("textbox", { name: "New task title" })).toBeFocused();
});

test("adds, completes and filters tasks on the selected date and keeps them across date changes", async ({
  page,
}) => {
  const planner = page.getByRole("region", { name: "Selected date" });
  const feb28 = page.getByRole("gridcell", { name: "Wednesday, February 28, 2024" });
  const feb29 = page.getByRole("gridcell", { name: "Thursday, February 29, 2024" });
  const addTitle = planner.getByRole("textbox", { name: "New task title" });
  const filter = planner.getByLabel("Show tasks");
  const task = planner.getByRole("checkbox", { name: "Share review notes" });

  await feb29.click();
  await addTitle.fill("Share review notes");
  await addTitle.press("Enter");
  await expect(addTitle).toBeFocused();
  await expect(addTitle).toHaveValue("");
  await expect(task).not.toBeChecked();

  await filter.selectOption("pending");
  await task.press("Space");
  await expect(planner.getByText("No tasks match this filter")).toBeVisible();
  await expect(filter).toBeFocused();
  await filter.selectOption("completed");
  await expect(task).toBeChecked();

  await feb28.click();
  await expect(feb28).toBeFocused();
  await expect(task).toHaveCount(0);
  await expect(planner.getByRole("checkbox", { name: "Send the sprint agenda" })).not.toBeChecked();

  await feb29.click();
  await expect(task).toBeChecked();
});
