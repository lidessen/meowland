import { expect, test } from "@playwright/test";

for (const direction of ["Tab", "Shift+Tab"])
  for (const nested of [false, true])
    test(`${direction} leaves ${nested ? "a nested" : "an action"} menu without selecting or submitting`, async ({
      page,
      browserName,
    }) => {
      await page.goto("/canvas.html?story=menu-navigation");
      await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
      const trigger = page.getByRole("button", { name: "Actions", exact: true });
      await trigger.press("ArrowDown");
      if (nested) {
        await page.keyboard.press("End");
        await page.keyboard.press("ArrowRight");
        await expect(page.getByRole("menuitem", { name: "Plain text" })).toBeFocused();
      } else await expect(page.getByRole("menuitem", { name: "Remove item" })).toBeFocused();
      await page.keyboard.press(
        browserName === "webkit" ? direction.replace("Tab", "Alt+Tab") : direction,
      );
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(
        page.getByRole("button", {
          name: direction === "Tab" ? "After menu" : "Before menu",
          exact: true,
        }),
      ).toBeFocused();
      await expect(page.getByLabel("Menu action count")).toHaveText("0");
      await expect(page.getByLabel("Form submit count")).toHaveText("0");
    });

for (const direction of ["Tab", "Shift+Tab"])
  for (const retained of [false, true])
    test(`${direction} retains native order when a controlled menu ${retained ? "refuses" : "accepts"} dismissal`, async ({
      page,
      browserName,
    }) => {
      await page.goto("/canvas.html?story=menu-navigation");
      await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
      const trigger = page.getByRole("button", {
        name: retained ? "Retained actions" : "Controlled actions",
        exact: true,
      });
      await trigger.press("ArrowDown");
      await expect(
        page.getByRole("menuitem", {
          name: retained ? "Retained action" : "Controlled action",
          exact: true,
        }),
      ).toBeFocused();
      await page.keyboard.press(
        browserName === "webkit" ? direction.replace("Tab", "Alt+Tab") : direction,
      );
      await expect(
        page.getByRole("button", {
          name: retained
            ? direction === "Tab"
              ? "Submit form"
              : "Retained actions"
            : direction === "Tab"
              ? "After controlled menu"
              : "Before controlled menu",
          exact: true,
        }),
      ).toBeFocused();
      await expect(page.getByRole("menu")).toHaveCount(retained ? 1 : 0);
      await expect(page.getByLabel("Menu action count")).toHaveText("0");
      await expect(page.getByLabel("Form submit count")).toHaveText("0");
    });

test("nested menus enter and return by keyboard, close the chain on selection, and work by click", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=menu-nested");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Format actions", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Export format", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: "Markdown", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "More formats", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: "Plain text", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: "More formats", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "Export format", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Selected Markdown." })).toBeVisible();
  await trigger.click();
  await page.getByRole("menuitem", { name: "Export format", exact: true }).click();
  await page.getByRole("menuitem", { name: "More formats", exact: true }).click();
  await page.getByRole("menuitem", { name: "Plain text", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Selected Plain text." })).toBeVisible();
  await trigger.click();
  await page.getByRole("menuitem", { name: "Unavailable submenu", exact: true }).hover();
  await expect(page.getByRole("menuitem", { name: "Unreachable item" })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Export format", exact: true }).hover();
  await expect(page.getByRole("menuitem", { name: "Markdown", exact: true })).toBeVisible();
  // The menu legitimately covers the feedback directly below its trigger.
  // Dismiss using the empty viewport edge, not an obscured underlying control.
  const viewport = page.viewportSize()!;
  await page.mouse.click(viewport.width - 16, viewport.height - 16);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("pressing the root trigger closes the whole nested menu", async ({ page }) => {
  await page.goto("/canvas.html?story=menu-nested");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Format actions", exact: true });
  await trigger.click();
  await page.getByRole("menuitem", { name: "Export format", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Markdown", exact: true })).toBeVisible();
  await trigger.click();
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("Menu skips disabled actions, supports typeahead and returns focus after Escape and selection", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=menu-actions");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Actions", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused();
  await expect(page.getByRole("menuitem", { name: "Export (unavailable)" })).toBeDisabled();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Copy" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Remove" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Remove" })).toBeFocused();
  await page
    .getByRole("menuitem", { name: "Remove" })
    .dispatchEvent("keydown", { key: "c", bubbles: true });
  await expect(page.getByRole("menuitem", { name: "Copy" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("menu")).toBeHidden();
  await trigger.click();
  await page.getByRole("menuitem", { name: "Copy" }).click();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Selected Copy." })).toBeVisible();
});

test("Toast remains until its owner closes it", async ({ page }) => {
  await page.goto("/canvas.html?story=toast-feedback");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.getByRole("button", { name: "Show toast" }).click();
  const toast = page.locator('[data-slot="toast"]').filter({ hasText: "Saved the local sample." });
  await expect(toast).toBeVisible();
  await page.getByRole("button", { name: "Dismiss toast" }).click();
  await expect(toast).toHaveCount(0);
});

test("dynamic disabled items, synchronous cancellation and native link navigation", async ({
  page,
  context,
}) => {
  await page.goto("/canvas.html?story=menu-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.getByRole("button", { name: "Native actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Dynamic action" })).toBeDisabled();
  await page.getByRole("menuitem", { name: "Canceled action" }).click();
  await expect(page.getByLabel("Action receipt")).toHaveText("Canceled: mouse");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Enable menu item" }).click();
  await page.getByRole("button", { name: "Native actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Dynamic action" })).toBeEnabled();
  const canceledLink = page.getByRole("menuitem", { name: "Canceled link" });
  await canceledLink.focus();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Action receipt")).toHaveText("Canceled link: keyboard");
  await expect(page.getByRole("menu")).toBeVisible();
  const opened = context.waitForEvent("page");
  await page
    .getByRole("menuitem", { name: "Native link" })
    .click({ modifiers: [process.platform === "darwin" ? "Meta" : "Control"] });
  const destination = await opened;
  await destination.waitForLoadState();
  expect(destination.url()).toContain("#native-menu-target");
  await destination.close();
});

test("context menu changes its virtual anchor without replacing the open surface", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=context-menu");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const region = page.getByText("Right-click this card for file actions.");
  await region.click({ button: "right", position: { x: 5, y: 5 } });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  const first = await menu.boundingBox();
  await menu.evaluate((element) => {
    (element as HTMLElement & { marker?: string }).marker = "same";
  });
  await region.click({ button: "right", position: { x: 90, y: 5 } });
  await expect.poll(async () => (await menu.boundingBox())!.x).toBeGreaterThan(first!.x + 40);
  expect(
    await menu.evaluate((element) => (element as HTMLElement & { marker?: string }).marker),
  ).toBe("same");
  await page.keyboard.press("Escape");
  await region.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Open", exact: true })).toBeFocused();
});
