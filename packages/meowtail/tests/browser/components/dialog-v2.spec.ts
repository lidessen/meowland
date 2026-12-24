import { expect, test } from "@playwright/test";

test("a plain dialog scrolls to its close action in a short viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 330 });
  await page.goto("/canvas.html?story=dialog-v2");
  const trigger = page.getByRole("button", { name: "Open native dialog" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  const close = dialog.getByRole("button", { name: "Close dialog", exact: true });
  await expect(dialog.getByRole("textbox", { name: "Dialog draft" })).toBeFocused();
  await close.evaluate((button) => {
    for (let index = 0; index < 20; index++) {
      const paragraph = button.ownerDocument.createElement("p");
      paragraph.textContent = "Review the current draft before closing.";
      button.before(paragraph);
    }
  });
  await expect(close).not.toBeInViewport();
  await dialog.hover();
  await page.mouse.wheel(0, 2000);
  await expect(close).toBeInViewport({ ratio: 1 });
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("native dialog switches modality without replacing the draft or focused button", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=dialog-v2");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Open native dialog" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
  const input = dialog.getByRole("textbox", { name: "Dialog draft" });
  await input.fill("A retained draft");
  const mode = dialog.getByRole("button", { name: "Toggle modal" });
  await mode.press("Enter");
  await expect.poll(() => dialog.evaluate((element) => element.matches(":modal"))).toBe(false);
  await expect(mode).toBeFocused();
  await expect(input).toHaveValue("A retained draft");
  await mode.press("Enter");
  await expect.poll(() => dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
  await expect(mode).toBeFocused();
  await expect(input).toHaveValue("A retained draft");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("native form submission returns its value and controlled cancellation retains the dialog", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=dialog-v2");
  await page.getByRole("button", { name: "Open from controller" }).click();
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  await dialog.getByRole("button", { name: "Save via form" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel("Dialog result")).toHaveText("form-submit:saved");
  await page.getByRole("button", { name: "Toggle refusal" }).click();
  await page.getByRole("button", { name: "Open native dialog" }).click();
  await dialog.getByRole("button", { name: "Save via form" }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close natively" }).click();
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
});

test("an unmanaged native dialog above a popup receives Escape first", async ({ page }) => {
  await page.goto("/canvas.html?story=dialog-v2");
  await page.getByRole("button", { name: "Open lower popup" }).click();
  const popup = page.locator("#lower-popover");
  await expect(popup).toBeVisible();
  await page.getByRole("button", { name: "Open unmanaged dialog" }).click();
  const native = page.getByRole("dialog", { name: "Unmanaged native dialog" });
  await expect(native).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(native).toBeHidden();
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
});
