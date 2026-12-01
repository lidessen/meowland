import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/canvas.html?story=toolbar-segmented-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
});

test("native toolbar actions and an embedded segmented group retain their separate keys", async ({
  page,
  browserName,
}) => {
  const toolbar = page.getByRole("toolbar", { name: "Editing tools" });
  const save = toolbar.getByRole("button", { name: "Save" });
  const guide = toolbar.getByRole("link", { name: "Guide" });
  const group = toolbar.getByRole("radiogroup", { name: "View mode" });
  const list = group.getByRole("radio", { name: "List 2" });
  const grid = group.getByRole("radio", { name: "Grid" });
  await expect(group.getByRole("radio", { name: "Disabled" })).toBeDisabled();
  await expect(list).not.toBeChecked();
  await expect(grid).not.toBeChecked();
  await save.focus();
  await page.keyboard.press("ArrowRight");
  await expect(guide).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(save).toBeFocused();
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(list).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(grid).toBeFocused();
  await expect(grid).toBeChecked();
  await expect(save).not.toBeFocused();
  await group.evaluate((node) => node.setAttribute("dir", "rtl"));
  await page.keyboard.press("ArrowRight");
  await expect(list).toBeChecked();
  await expect(list).toBeFocused();
  expect(
    await page
      .locator("#first-form")
      .evaluate((node: HTMLFormElement) => new FormData(node).get("view")),
  ).toBe("list");
});

test("native radios follow a changed external form owner and reset without inventing a selection", async ({
  page,
}) => {
  const group = page.getByRole("radiogroup", { name: "View mode" });
  const list = group.getByRole("radio", { name: "List 2" });
  const grid = group.getByRole("radio", { name: "Grid" });
  await grid.check();
  await group.evaluate((node) => {
    node.setAttribute("form", "second-form");
    for (const radio of node.querySelectorAll('input[type="radio"]'))
      radio.setAttribute("form", "second-form");
  });
  await page.getByRole("button", { name: "Reset first" }).click();
  await expect(grid).toBeChecked();
  await page.getByRole("button", { name: "Reset second" }).click();
  await expect(grid).not.toBeChecked();
  await expect(list).not.toBeChecked();
  expect(
    await page
      .locator("#second-form")
      .evaluate((node: HTMLFormElement) => new FormData(node).has("view")),
  ).toBe(false);
});

test("an unselected radio group enters from either end in reading order", async ({
  page,
  browserName,
}) => {
  const group = page.getByRole("radiogroup", { name: "View mode" });
  const first = group.getByRole("radio", { name: "List 2" });
  const last = group.getByRole("radio", { name: "Grid" });
  await page.getByRole("textbox", { name: "After controls" }).focus();
  await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  await expect(last).toBeFocused();
  await expect(first).not.toBeChecked();
  await expect(last).not.toBeChecked();
});
