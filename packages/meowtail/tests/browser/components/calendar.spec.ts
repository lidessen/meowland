import { expect, test } from "@playwright/test";

test("the Calendar keeps one grid tab stop, moves across months and exposes event details", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/canvas.html?story=calendar");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const grid = page.getByRole("grid");
  const feb28 = grid.getByRole("gridcell", { name: "Wednesday, February 28, 2024" });
  const feb29 = grid.getByRole("gridcell", { name: "Thursday, February 29, 2024" });
  const march1 = grid.getByRole("gridcell", { name: "Friday, March 1, 2024" });
  const march2 = grid.getByRole("gridcell", { name: "Saturday, March 2, 2024" });

  await expect(grid).toHaveAccessibleName("February 2024");
  await expect(grid.getByRole("columnheader").first()).toHaveAccessibleName("Monday");
  await expect(grid.locator("[tabindex='0']")).toHaveCount(1);
  await expect(feb29).toHaveAttribute("aria-current", "date");
  await expect(feb29).toHaveAccessibleDescription("2 events");

  await page.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(feb28).toBeFocused();
  await expect(feb28).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(grid.getByRole("gridcell", { name: "Wednesday, February 21, 2024" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(feb29).toBeFocused();
  await expect(feb28).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(feb29).toHaveAttribute("aria-selected", "true");
  const events = page.getByRole("region", { name: "Release events" });
  await expect(events.getByText("Planning review, Launch rehearsal")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(grid).toHaveAccessibleName("March 2024");
  await expect(march1).toBeFocused();
  await expect(march1).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Space");
  await expect(march1).toHaveAttribute("aria-selected", "false");
  await expect(events.getByText("Planning review, Launch rehearsal")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(march2).toBeFocused();
  await page.keyboard.press("Space");
  await expect(march2).toHaveAttribute("aria-selected", "true");
  await expect(events.getByText("Release briefing", { exact: true })).toBeVisible();
  await expect(grid.locator("[tabindex='0']")).toHaveCount(1);
  await page.keyboard.press("Tab");
  const notes = events.getByText("Release schedule notes");
  await expect(notes).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(events.getByText(/All review and rehearsal notes/)).toBeVisible();

  const today = page.getByRole("button", { name: "Today", exact: true });
  await today.click();
  await expect(grid).toHaveAccessibleName("February 2024");
  await expect(today).toBeFocused();
  await expect(feb29).toHaveAttribute("tabindex", "0");
  await expect(feb29).toHaveAttribute("aria-selected", "false");
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(grid).toHaveAccessibleName("January 2024");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(grid).toHaveAccessibleName("February 2024");
});
