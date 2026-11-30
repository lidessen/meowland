import { expect, test } from "@playwright/test";

test("navigation rail preserves native destinations and keyboard focus while expanding", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("/canvas.html?story=icon-rail");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const rail = page.getByRole("navigation", { name: "Sample navigation rail light" });
  const drawer = rail.locator('[data-slot="navigation-rail-drawer"]');
  const current = rail.getByRole("link", { name: "Current item" });
  const shortcut = rail.locator('[data-slot="navigation-rail-section-shortcut"] a');
  const child = rail.getByRole("link", { name: "Group item", includeHidden: true });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toHaveAttribute("data-current", "");
  await expect(current).not.toHaveAttribute("aria-selected", "true");
  await expect(current).toHaveAttribute("href", "#first");
  await expect(current).not.toHaveAttribute("type", "button");
  const outerWidth = await rail.evaluate((element) => element.getBoundingClientRect().width);
  await rail.hover();
  await expect(drawer).toHaveAttribute("data-open", "");
  await expect
    .poll(() => drawer.evaluate((element) => element.getBoundingClientRect().width))
    .toBeGreaterThan(outerWidth);
  expect(await rail.evaluate((element) => element.getBoundingClientRect().width)).toBe(outerWidth);
  await expect(child).toBeVisible();
  await current.evaluate((element) =>
    element.addEventListener("click", (event) => {
      event.preventDefault();
      Object.assign(window, {
        navigationClick: {
          meta: (event as MouseEvent).metaKey,
          target: event.currentTarget === element,
        },
      });
    }),
  );
  await current.click({ modifiers: ["Meta"] });
  expect(
    await page.evaluate(() => (window as unknown as { navigationClick: unknown }).navigationClick),
  ).toEqual({ meta: true, target: true });
  await page.mouse.move(1090, 790);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(drawer).not.toHaveAttribute("data-open", "");
  await expect(shortcut).toBeVisible();
  const after = await rail.evaluateHandle((element) => {
    const button = document.createElement("button");
    button.textContent = "After rail";
    element.parentElement!.append(button);
    button.focus();
    return button;
  });
  const backwards = browserName === "webkit" ? "Shift+Alt+Tab" : "Shift+Tab";
  const forwards = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(backwards);
  await expect(shortcut).toBeFocused();
  await expect(drawer).toHaveAttribute("data-open", "");
  await expect(shortcut).toBeVisible();
  await expect(child).toBeVisible();
  await page.keyboard.press(forwards);
  await expect(child).toBeFocused();
  await page.keyboard.press(backwards);
  await expect(rail.locator(":focus-visible")).toHaveCount(1);
  await after.dispose();
});
