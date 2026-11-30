import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`drawer and image viewer dismiss by native scrim at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/canvas.html?story=native-presets");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const drawerTrigger = page.getByRole("button", { name: "Open drawer" });
    await drawerTrigger.click();
    const drawer = page.getByRole("dialog", { name: "Test navigation" });
    await expect(drawer).toBeVisible();
    expect(await drawer.evaluate((node) => node.matches(":modal"))).toBe(true);
    const rect = (await drawer.boundingBox())!;
    expect(rect.width).toBeLessThan(width);
    await page.mouse.click(width - 4, 4);
    await expect(drawer).toHaveCount(0);
    await expect(page.getByLabel("Last change")).toHaveText("outside-press:mouse");
    await expect(drawerTrigger).toBeFocused();

    const imageTrigger = page.getByRole("button", { name: "Open image" });
    await imageTrigger.click();
    const viewer = page.getByRole("dialog", { name: "Test image" });
    await expect(viewer.getByRole("button", { name: "Close image preview" })).toBeFocused();
    await page.mouse.click(2, 2);
    await expect(viewer).toHaveCount(0);
    await expect(imageTrigger).toBeFocused();
  });
}

test("a canceled outside dismissal stays modal and nested Escape closes only its top layer", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=native-presets");
  await page.getByRole("button", { name: "Toggle refusal" }).click();
  await page.getByRole("button", { name: "Open drawer" }).click();
  const drawer = page.getByRole("dialog", { name: "Test navigation" });
  const { width } = page.viewportSize()!;
  await page.mouse.click(width - 4, 4);
  await expect(drawer).toBeVisible();
  expect(await drawer.evaluate((node) => node.matches(":modal"))).toBe(true);
  await drawer.getByRole("button", { name: "Open nested dialog" }).click();
  const nested = page.getByRole("dialog", { name: "Nested dialog" });
  await expect(nested).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(nested).toHaveCount(0);
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Open nested dialog" })).toBeFocused();
});

test("changing the image resets loading without remounting the dialog", async ({ page }) => {
  await page.goto("/canvas.html?story=native-presets");
  await page.getByRole("button", { name: "Open image" }).click();
  const dialog = page.getByRole("dialog", { name: "Test image" });
  const preview = dialog.locator('[data-slot="image-preview"]');
  await expect(preview).toHaveAttribute("data-image-state", "failed");
  await dialog.evaluate((node) => {
    (node as HTMLElement & { marker?: string }).marker = "same";
  });
  await dialog.getByRole("button", { name: "Load image" }).click();
  await expect(preview).toHaveAttribute("data-image-state", "ready");
  await expect(dialog.getByRole("img", { name: "Blue image" })).toBeVisible();
  expect(await dialog.evaluate((node) => (node as HTMLElement & { marker?: string }).marker)).toBe(
    "same",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open image" })).toBeFocused();
});

test.describe("touch dismissal", () => {
  test.use({ hasTouch: true });
  test("a tap on each modal backdrop dismisses it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/canvas.html?story=native-presets");
    await page.getByRole("button", { name: "Open drawer" }).tap();
    await page.touchscreen.tap(385, 5);
    await expect(page.getByRole("dialog", { name: "Test navigation" })).toHaveCount(0);
    await expect(page.getByLabel("Last change")).toHaveText("outside-press:touch");
    await page.getByRole("button", { name: "Open image" }).tap();
    await page.touchscreen.tap(2, 2);
    await expect(page.getByRole("dialog", { name: "Test image" })).toHaveCount(0);
  });
});

test("a controller's explicit return anchor wins over the current focus", async ({ page }) => {
  await page.goto("/canvas.html?story=native-presets");
  await page.getByRole("button", { name: "Open controller drawer" }).click();
  await expect(page.getByRole("dialog", { name: "Controller drawer" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Chosen focus target" })).toBeFocused();
});
