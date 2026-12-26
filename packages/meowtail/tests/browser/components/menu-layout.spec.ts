import { expect, test, type Locator, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type { mountMenuLayout } from "./menu-layout.fixture";

type FixtureWindow = Window & {
  mountMenuLayout: typeof mountMenuLayout;
};

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "menu-layout.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  await page.evaluate(() => (window as unknown as FixtureWindow).mountMenuLayout());
}

async function expectInsideViewport(menu: Locator, viewportWidth: number) {
  await expect(menu).toHaveAttribute("data-side", /^(top|bottom|left|right)$/);
  await expect
    .poll(() =>
      menu.evaluate((node, viewportWidth) => {
        const rect = node.getBoundingClientRect();
        return {
          inViewport: rect.x >= -0.5 && rect.right <= viewportWidth + 0.5,
          readableWidth: rect.width >= 144,
          noHorizontalOverflow: node.scrollWidth <= node.clientWidth + 1,
        };
      }, viewportWidth),
    )
    .toEqual({ inViewport: true, readableWidth: true, noHorizontalOverflow: true });
}

test("desktop menus cap long labels at 360px, align icons/shortcuts, and open submenus adjacent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mount(page);

  await page.getByRole("button", { name: "Long actions", exact: true }).click();
  const rootMenu = page.locator("#menu-layout-long");
  await expect(rootMenu).toBeVisible();
  await expectInsideViewport(rootMenu, 1280);
  const rootBox = (await rootMenu.boundingBox())!;
  expect(rootBox.width).toBeLessThanOrEqual(360.5);

  const longItem = rootMenu.getByRole("menuitem", {
    name: /Export quarterly financial reliability summary/,
  });
  const iconBox = (await longItem.locator('[data-slot="menu-icon"]').boundingBox())!;
  const shortcutBox = (await longItem.locator('[data-slot="menu-shortcut"]').boundingBox())!;
  const label = longItem.locator('[data-slot="menu-label"]');
  const labelBox = (await label.boundingBox())!;
  expect(iconBox.x).toBeGreaterThanOrEqual(rootBox.x);
  expect(shortcutBox.x + shortcutBox.width).toBeLessThanOrEqual(rootBox.x + rootBox.width);
  expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(shortcutBox.x + 0.5);
  expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Compact actions", exact: true }).click();
  const compactRoot = page.locator("#menu-layout-compact");
  await expect(compactRoot).toBeVisible();
  await compactRoot.getByRole("menuitem", { name: "Export format", exact: true }).click();
  const subMenu = compactRoot.getByRole("menu");
  await expect(subMenu).toBeVisible();
  await expect(subMenu).toHaveAttribute("data-side", /^(left|right)$/);
  const anchor = (await compactRoot.locator('[aria-haspopup="menu"]').boundingBox())!;
  const subBox = (await subMenu.boundingBox())!;
  expect(subBox.x - (anchor.x + anchor.width)).toBeCloseTo(6, 0);
});

for (const width of [320, 360]) {
  test(`nested menu story stays inside the ${width}px viewport and readable`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/canvas.html?story=menu-nested");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

    await page.getByRole("button", { name: "Format actions", exact: true }).click();
    await page.getByRole("menuitem", { name: "Export format", exact: true }).click();
    await page.getByRole("menuitem", { name: "More formats", exact: true }).click();

    const menus = page.getByRole("menu");
    await expect(menus).toHaveCount(3);
    for (let index = 0; index < 3; index++) {
      await expectInsideViewport(menus.nth(index), width);
    }

    const leaf = page.getByRole("menuitem", { name: "Plain text", exact: true });
    const leafBox = (await leaf.boundingBox())!;
    expect(leafBox.width).toBeGreaterThanOrEqual(120);
    expect(leafBox.height).toBeLessThanOrEqual(48);
    await leaf.click();
    await expect(
      page.getByRole("status").filter({ hasText: "Selected Plain text." }),
    ).toBeVisible();
  });

  test(`long-label nested menus stay inside the ${width}px viewport without overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await mount(page);

    await page.getByRole("button", { name: "Long actions", exact: true }).click();
    await page.getByRole("menuitem", { name: /Export format/ }).click();
    await page.getByRole("menuitem", { name: "More formats", exact: true }).click();

    const menus = page.getByRole("menu");
    await expect(menus).toHaveCount(3);
    for (let index = 0; index < 3; index++) {
      await expectInsideViewport(menus.nth(index), width);
    }

    await page.getByRole("menuitem", { name: "Plain text", exact: true }).click();
    await expect(page.locator("#menu-layout-status")).toHaveText("Selected Plain text.");
  });
}

test.describe("touch tap on an open submenu trigger", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 700 } });

  test("steps back one level per tap and keeps the root action reachable", async ({ page }) => {
    await page.goto("/canvas.html?story=menu-nested");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const menus = page.getByRole("menu");
    const tapItem = (name: string) => page.getByRole("menuitem", { name, exact: true }).tap();

    await page.getByRole("button", { name: "Format actions", exact: true }).tap();
    await expect(menus).toHaveCount(1);
    await tapItem("Export format");
    await expect(menus).toHaveCount(2);
    await tapItem("More formats");
    await expect(menus).toHaveCount(3);
    await tapItem("More formats");
    await expect(menus).toHaveCount(2);
    await tapItem("Export format");
    await expect(menus).toHaveCount(1);
    await tapItem("Copy");
    await expect(menus).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Selected Copy." })).toBeVisible();
  });
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("menu items and submenu triggers meet the 44px minimum hit height", async ({ page }) => {
    await mount(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);

    await page.getByRole("button", { name: "Long actions", exact: true }).click();
    const items = page.locator("#menu-layout-long").getByRole("menuitem");
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(3);
    for (let index = 0; index < count; index++) {
      const box = (await items.nth(index).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});
