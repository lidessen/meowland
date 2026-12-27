import { expect, test } from "@playwright/test";

test("confirmations run in order and settle with distinct answers", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Queue confirmations" }).click();
  const first = page.getByRole("alertdialog", { name: "First decision" });
  await expect(first).toBeVisible();
  await expect(first.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expect(page.getByRole("alertdialog", { name: "Second decision" })).toHaveCount(0);
  await first.getByRole("button", { name: "Confirm" }).click();
  const second = page.getByRole("alertdialog", { name: "Second decision" });
  await expect(second).toBeVisible();
  await second.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Host results")).toHaveText("confirm,cancel");
});

test("queued abort and host unmount settle each pending request", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Queue and abort" }).click();
  const first = page.getByRole("alertdialog", { name: "Keep first" });
  await expect(first).toBeVisible();
  await first.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Host results")).toHaveText("cancel,abort");
  await page.getByRole("button", { name: "Queue and unmount" }).click();
  await expect(page.getByLabel("Host results")).toHaveText("unmount,unmount");
});

test("aborting an active confirmation closes it and resolves abort", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Abort active confirmation" }).click();
  await expect(page.getByLabel("Host results")).toHaveText("abort");
  await expect(page.getByRole("alertdialog", { name: "Active abort" })).toHaveCount(0);
});

test("waiting toast starts its own clock only when visible", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Queue toasts" }).click();
  const first = page.locator('[data-slot="toast"]').filter({ hasText: "First toast" });
  const second = page.locator('[data-slot="toast"]').filter({ hasText: "Second toast" });
  await expect(first).toBeVisible();
  await first.getByRole("button", { name: "Dismiss notification" }).focus();
  await page.waitForTimeout(700);
  await expect(first).toBeVisible();
  await expect(second).toHaveCount(0);
  await page.getByRole("button", { name: "Queue toasts" }).focus();
  await expect(first).toHaveCount(0);
  await expect(second).toBeVisible();
  await expect(second).toHaveCount(0);
});

test("native modal defers toast visibility and its clock until modal closes", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Open native blocker" }).click();
  const modal = page.getByRole("dialog", { name: "Native blocker" });
  await modal.getByRole("button", { name: "Toast during modal" }).click();
  const toast = page.locator('[data-slot="toast"]').filter({ hasText: "Deferred toast" });
  await expect(toast).toBeHidden();
  await page.waitForTimeout(800);
  await expect(toast).toBeHidden();
  await modal.getByRole("button", { name: "Close native blocker" }).click();
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(0);
});

test("host confirmation remains usable over an existing native modal", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Open native blocker" }).click();
  const modal = page.getByRole("dialog", { name: "Native blocker" });
  const trigger = modal.getByRole("button", { name: "Confirm during modal" });
  await trigger.focus();
  await trigger.press("Enter");
  const confirmation = page.getByRole("alertdialog", { name: "Nested confirmation" });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Confirm" }).click();
  await expect(confirmation).toHaveCount(0);
  await expect(modal).toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel("Host results")).toHaveText("confirm");
});

test("a separate runtime has an independent queue and notifications", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Toast first runtime" }).click();
  await page.getByRole("button", { name: "Toast second runtime" }).click();
  const first = page.locator('[data-slot="toast"]').filter({ hasText: "First runtime toast" });
  const second = page.locator('[data-slot="toast"]').filter({ hasText: "Second runtime toast" });
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  await first
    .getByRole("button", { name: "Dismiss notification" })
    .evaluate((node: HTMLElement) => node.click());
  await expect(first).toHaveCount(0);
  await expect(second).toBeVisible();
});

test("alertdialog ignores backdrop and Escape resolves cancel", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Queue confirmations" }).click();
  const first = page.getByRole("alertdialog", { name: "First decision" });
  await expect(first).toHaveAttribute("aria-modal", "true");
  const description = await first.getAttribute("aria-describedby");
  expect(description).toBeTruthy();
  await expect(page.locator(`[id="${description}"]`)).toHaveText("Review the first action.");
  await page.mouse.click(2, 2);
  await expect(first).toBeVisible();
  await page.keyboard.press("Escape");
  const second = page.getByRole("alertdialog", { name: "Second decision" });
  await expect(second).toBeVisible();
  await second.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Host results")).toHaveText("cancel,cancel");
});

test("a failing asynchronous toast action stays available and reports one attempt", async ({
  page,
}) => {
  const start = new Date("2026-01-01T00:00:00.000Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Show retry toast" }).click();
  const toast = page.locator('[data-slot="toast"]').filter({ hasText: "Retry notification" });
  const action = toast.getByRole("button", { name: "Retry" });
  await action.focus();
  await action.press("Enter");
  await expect(action).toHaveAttribute("aria-busy", "true");
  await action.evaluate((node: HTMLElement) => node.click());
  await expect(page.getByLabel("Retry attempts")).toHaveText("1");
  await page.clock.runFor(100);
  await expect(action).toHaveAttribute("data-error", "");
  await expect(toast).toBeVisible();
  await expect(action).toBeFocused();
});

test("a host mounted inside the active modal keeps its toast interactive", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Open native blocker" }).click();
  const modal = page.getByRole("dialog", { name: "Native blocker" });
  await modal.getByRole("button", { name: "Toast inside modal" }).click();
  const toast = modal.locator('[data-slot="toast"]').filter({ hasText: "Inside toast" });
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(toast).toHaveCount(0);
  await expect(modal).toBeVisible();
});

test("a manually inert host also defers its toast while a modal popover is open", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Open manual modal" }).click();
  const modal = page.getByRole("dialog", { name: "Manual modal" });
  await modal.getByRole("button", { name: "Toast during manual modal" }).click();
  const toast = page.locator('[data-slot="toast"]').filter({ hasText: "Manual modal toast" });
  await expect(toast).toBeHidden();
  await page.waitForTimeout(700);
  await modal.getByRole("button", { name: "Close manual modal" }).click();
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(0);
});

test("a rejected alert action keeps focus and announces inside the modal", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  await page.getByRole("button", { name: "Open async alert" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Async review" });
  const action = dialog.getByRole("button", { name: "Run async" });
  await action.focus();
  await action.press("Enter");
  await expect(action).toHaveAttribute("aria-busy", "true");
  await action.evaluate((node: HTMLElement) => node.click());
  await expect(page.locator('output[aria-label="Alert attempts"]')).toHaveText("1");
  await expect(action).toHaveAttribute("data-error", "");
  await expect(dialog).toBeVisible();
  await expect(action).toBeFocused();
  await expect(dialog.locator('[data-meowtail-announcer] [role="alert"]')).toHaveText(
    "Action failed.",
  );
  const complete = dialog.getByRole("button", { name: "Complete async" });
  await complete.click();
  await expect(complete).toHaveAttribute("aria-busy", "true");
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeHidden();
});

test("a stale async confirmation cannot close a later reopening", async ({ page }) => {
  await page.goto("/canvas.html?story=overlay-host");
  const trigger = page.getByRole("button", { name: "Open async alert" });
  await trigger.click();
  const dialog = page.getByRole("alertdialog", { name: "Async review" });
  await dialog.getByRole("button", { name: "Complete async" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(650);
  await expect(dialog).toBeVisible();
});
