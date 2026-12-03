import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/canvas.html?story=${id}&embedded=1`;

async function open(page: Page, id: string, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(story(id));
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}
const aside = (page: Page) => page.locator('aside[aria-label="Workspace"]');
const trigger = (page: Page) => page.getByRole("button", { name: "Toggle sidebar" });
const tooltip = (page: Page) => page.locator('[role="tooltip"]');
const width = (page: Page) =>
  aside(page).evaluate((element) => element.getBoundingClientRect().width);

for (const viewport of [1024, 1280]) {
  test(`a collapsed icon sidebar is a column of icons at ${viewport}px`, async ({ page }) => {
    await open(page, "sidebar-icon", viewport);
    await expect(aside(page)).toBeVisible();
    await expect(aside(page)).toHaveAttribute("data-collapsed", "");
    await expect(aside(page)).toHaveAttribute("data-collapsible", "icon");
    // The icon column, not the full sidebar.
    expect(await width(page)).toBeLessThan(80);
    // Names survive while the label is hidden from sight.
    for (const name of ["Overview", "Orders", "Products", "Reports", "Settings"]) {
      const item = aside(page).getByRole("link", { name });
      await expect(item).toBeVisible();
      const box = await item.boundingBox();
      expect(box!.width).toBeLessThan(60);
      expect(box!.width).toBeGreaterThanOrEqual(36);
    }
    await expect(aside(page).getByRole("link", { name: "Products" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // Group titles, descriptions, meta and the search are hidden; the header keeps its icon.
    await expect(aside(page).getByText(/^Workspace/)).toBeHidden();
    await expect(aside(page).getByText("Open and packed")).toBeHidden();
    await expect(aside(page).getByText("Today")).toBeHidden();
    await expect(aside(page).getByText("Search")).toBeHidden();
    await expect(aside(page).getByText("Northwind")).toBeHidden();
    await expect(aside(page).getByText("Maya Ortiz")).toBeHidden();
    await expect(aside(page).locator('[data-slot="sidebar-header"] svg')).toBeVisible();
    await expect(
      aside(page).locator('[data-slot="sidebar-footer"] [data-slot="avatar"]'),
    ).toBeVisible();
  });
}

test("a badge shrinks to a dot that keeps its text", async ({ page }) => {
  await open(page, "sidebar-icon", 1280);
  const orders = aside(page).getByRole("link", { name: "Orders" });
  const badge = orders.locator('[data-slot="sidebar-content-menu-badge"]');
  const box = await badge.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(8);
  expect(box!.height).toBeLessThanOrEqual(8);
  // The dot sits on the icon's corner, inside the item.
  const item = await orders.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(item!.x);
  expect(box!.x + box!.width).toBeLessThanOrEqual(item!.x + item!.width);
  await expect(badge).toHaveText("12");
  // A warning badge is a different color from an accent one.
  const colors = await Promise.all(
    ["Orders", "Reports"].map((name) =>
      aside(page)
        .getByRole("link", { name })
        .locator('[data-slot="sidebar-content-menu-badge"]')
        .evaluate((element) => getComputedStyle(element).backgroundColor),
    ),
  );
  expect(colors[0]).not.toBe(colors[1]);
});

test("a collapsed item shows its label in a tooltip on hover and on keyboard focus", async ({
  page,
}) => {
  await open(page, "sidebar-icon", 1280);
  const products = aside(page).getByRole("link", { name: "Products" });
  await products.hover();
  await expect(tooltip(page).filter({ hasText: "Products" })).toBeVisible();
  // The tooltip repeats the name, so it is not also the item's description.
  await expect(products).not.toHaveAttribute("aria-describedby", /.+/);
  const box = await products.boundingBox();
  const tip = await tooltip(page).filter({ hasText: "Products" }).boundingBox();
  expect(tip!.x).toBeGreaterThanOrEqual(box!.x + box!.width - 1);
  await page.mouse.move(700, 600);
  await expect(tooltip(page).filter({ hasText: "Products" })).toBeHidden();

  await aside(page).getByRole("link", { name: "Overview" }).focus();
  await page.keyboard.press("Tab");
  await expect(aside(page).getByRole("link", { name: "Orders" })).toBeFocused();
  await expect(tooltip(page).filter({ hasText: "Orders" })).toBeVisible();
  // An item's description is still its description.
  await expect(aside(page).getByRole("link", { name: "Orders" })).toHaveAccessibleDescription(
    "Open and packed",
  );
});

test("the trigger expands and collapses the rail and the tooltips follow", async ({ page }) => {
  await open(page, "sidebar-icon", 1280);
  const collapsed = await width(page);
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
  await trigger(page).click();
  await expect(aside(page)).not.toHaveAttribute("data-collapsed", "");
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "true");
  expect(await width(page)).toBeGreaterThan(collapsed + 120);
  await expect(aside(page).getByText(/^Workspace/)).toBeVisible();
  await expect(aside(page).getByText("Open and packed")).toBeVisible();
  await expect(aside(page).getByText("Northwind")).toBeVisible();
  await expect(aside(page).getByText("Search")).toBeVisible();
  // Expanded, the label is on screen and the tooltip stays away.
  const products = aside(page).getByRole("link", { name: "Products" });
  await products.hover();
  await page.waitForTimeout(600);
  await expect(tooltip(page).filter({ hasText: "Products" })).toBeHidden();
  await trigger(page).click();
  await expect(aside(page)).toHaveAttribute("data-collapsed", "");
  expect(await width(page)).toBe(collapsed);
});

test("an expanded icon sidebar shows the badge as a count", async ({ page }) => {
  await open(page, "sidebar-icon-expanded", 1280);
  const badge = aside(page)
    .getByRole("link", { name: "Orders" })
    .locator('[data-slot="sidebar-content-menu-badge"]');
  const box = await badge.boundingBox();
  expect(box!.width).toBeGreaterThan(12);
});

test("a narrow shell opens the icon sidebar fully expanded in the drawer", async ({ page }) => {
  await open(page, "sidebar-icon", 390);
  await expect(aside(page)).toBeHidden();
  await trigger(page).click();
  const drawer = page.locator('dialog[data-slot="drawer-content"]');
  await expect(drawer).toBeVisible();
  await expect(aside(page)).toBeVisible();
  await expect(aside(page)).not.toHaveAttribute("data-collapsed", "");
  await expect(aside(page).getByText("Open and packed")).toBeVisible();
  await expect(aside(page).getByText("Northwind")).toBeVisible();
  await aside(page).getByRole("link", { name: "Reports" }).click();
  await expect(drawer).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test("sidebar-03 is an icon sidebar whose trigger leads the page header", async ({ page }) => {
  await open(page, "block-sidebar-03", 1280);
  const store = page.locator('aside[aria-label="Store"]');
  const toggle = page.getByRole("button", { name: "Toggle sidebar" });
  await expect(store).toHaveAttribute("data-collapsed", "");
  expect((await store.boundingBox())!.width).toBeLessThan(80);
  await store.getByRole("link", { name: "Orders" }).hover();
  await expect(tooltip(page).filter({ hasText: "Orders" })).toBeVisible();
  // The trigger sits before the title in the page header.
  const title = page.getByRole("heading", { name: "Products" });
  expect((await toggle.boundingBox())!.x).toBeLessThan((await title.boundingBox())!.x);
  await toggle.click();
  await expect(store).not.toHaveAttribute("data-collapsed", "");
  await expect(store.getByText("Customers")).toBeVisible();
  await expect(store.getByText("Orders").first()).toBeVisible();

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(store).toBeHidden();
  await toggle.click();
  await expect(page.locator('dialog[data-slot="drawer-content"]')).toBeVisible();
  await expect(store.getByText("Customers")).toBeVisible();
});

test("collapsed items stay native destinations and keep keyboard focus", async ({
  page,
  browserName,
}) => {
  await open(page, "sidebar-icon", 1280);
  const products = aside(page).getByRole("link", { name: "Products" });
  await expect(products).toHaveAttribute("href", "#products");
  await expect(products).not.toHaveAttribute("type", "button");
  await expect(products).not.toHaveAttribute("aria-selected", "true");
  // A modified click reaches the host's handler, which is what lets a router open a new tab.
  await products.evaluate((element) =>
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
  await products.click({ modifiers: ["Meta"] });
  expect(
    await page.evaluate(() => (window as unknown as { navigationClick: unknown }).navigationClick),
  ).toEqual({ meta: true, target: true });
  // Tab walks the icons in order and the focus ring stays on one item.
  const forwards = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await aside(page).getByRole("link", { name: "Overview" }).focus();
  await page.keyboard.press(forwards);
  await expect(aside(page).getByRole("link", { name: "Orders" })).toBeFocused();
  await page.keyboard.press(forwards);
  await expect(products).toBeFocused();
  await expect(aside(page).locator(":focus-visible")).toHaveCount(1);
});
