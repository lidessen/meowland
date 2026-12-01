import { expect, test } from "@playwright/test";
import { fullTabKey } from "../keyboard";

test("tooltip permits hover transit, Escape dismissal and normal keyboard navigation", async ({
  page,
  browserName,
}) => {
  await page.goto("/canvas.html?story=tooltip");
  const trigger = page.getByRole("button", { name: "Standalone preview", exact: true });
  const tooltip = page.getByRole("tooltip");
  await expect(trigger).toHaveAccessibleDescription(
    "View the current component in a standalone window to compare different sizes.",
  );
  await trigger.hover();
  await expect(tooltip).toBeVisible();
  await tooltip.hover();
  await expect(tooltip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeHidden();
  await trigger.focus();
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(trigger).toBeFocused();
  const next = fullTabKey(browserName);
  await page.keyboard.press(next);
  await expect(page.getByRole("textbox", { name: "Next item" })).toBeFocused();
  await page.keyboard.press(`Shift+${next}`);
  await expect(tooltip).toBeVisible();
  await page.keyboard.press(next);
  await expect(tooltip).toBeHidden();
});

test.describe("touch help", () => {
  test.use({ hasTouch: true });
  test("a touch tap does not open hover help; later keyboard focus still does", async ({
    page,
    browserName,
  }) => {
    await page.goto("/canvas.html?story=tooltip");
    const trigger = page.getByRole("button", { name: "Standalone preview", exact: true });
    await trigger.tap();
    await expect(page.getByRole("tooltip")).toBeHidden();
    await page.getByRole("textbox", { name: "Next item" }).focus();
    await page.keyboard.press(`Shift+${fullTabKey(browserName)}`);
    await expect(trigger).toBeFocused();
    await expect(page.getByRole("tooltip")).toBeVisible();
  });
});

test("button actions expose pending, recover after failure and follow RTL order", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/canvas.html?story=button-action");
  await page.getByRole("button", { name: "Focus report action" }).click();
  const send = page.getByRole("button", { name: "Send report", exact: true });
  await expect(send).toBeFocused();
  await send.press("Enter");
  const pending = page.getByRole("button", { name: "Sending report", exact: true });
  await expect(pending).toBeFocused();
  await expect(pending).toHaveAttribute("aria-busy", "true");
  await pending.press("Enter");
  await page.getByRole("button", { name: "Reject request" }).click();
  await expect(page.getByRole("alert")).toHaveText("The report could not be sent.");
  await expect(send).toHaveAttribute("data-error", "");
  await send.click();
  await page.getByRole("button", { name: "Complete request" }).click();
  await expect(send).not.toHaveAttribute("data-error", "");
  await page.getByRole("button", { name: "Toggle availability" }).click();
  await expect(send).toBeDisabled();
  const first = await page.getByRole("button", { name: "Save draft" }).boundingBox();
  const second = await page.getByRole("button", { name: "Cancel" }).boundingBox();
  expect(first!.x).toBeGreaterThanOrEqual(second!.x + second!.width - 1);
});

test("field group uses native group naming, description and disabled descendants", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=field-group");
  const managed = page.getByRole("group", { name: "Organization-managed settings" });
  await expect(managed).toHaveAccessibleDescription(
    "The organization manages this group; it cannot be changed now.",
  );
  await expect(managed.getByRole("textbox", { name: "Organization name" })).toBeDisabled();
  await expect(managed.getByRole("combobox", { name: "Visibility" })).toBeDisabled();
  const email = page.getByRole("textbox", { name: "Delivery address" });
  await email.fill("designer@example.com");
  await expect(email).toHaveValue("designer@example.com");
});

for (const width of [390, 1100]) {
  test(`aspect ratio retains both media shapes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/canvas.html?story=aspect-ratio");
    for (const [text, ratio] of [
      ["16 : 9 · Demo preview", 16 / 9],
      ["1 : 1 · Project cover", 1],
    ] as const) {
      const media = page.getByText(text, { exact: true });
      await expect(media).toBeVisible();
      const box = await media.boundingBox();
      expect(box!.width / box!.height).toBeCloseTo(ratio, 1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
  });
}
