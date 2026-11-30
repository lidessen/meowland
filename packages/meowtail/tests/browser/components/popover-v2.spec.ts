import { expect, test } from "@playwright/test";

test("auto presentation follows its container, retaining surface, input and focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Edit settings" });
  const panel = page.locator("#adaptive-popover");
  await trigger.click();
  await expect(panel).toHaveAttribute("data-presentation", "sheet");
  const input = page.getByRole("textbox", { name: "Settings draft" });
  await input.fill("Retain this draft");
  await input.focus();
  await page.keyboard.press("Escape");
  await expect(panel).toBeVisible();
  await expect(input).toBeFocused();
  await page.locator("[data-popup-container]").evaluate((element: HTMLElement) => {
    element.style.width = "700px";
  });
  await expect(panel).toHaveAttribute("data-presentation", "popup");
  await expect(input).toHaveValue("Retain this draft");
  await expect(input).toBeFocused();
  await page.locator("[data-popup-container]").evaluate((element: HTMLElement) => {
    element.style.width = "390px";
  });
  await expect(panel).toHaveAttribute("data-presentation", "sheet");
  await expect(input).toHaveValue("Retain this draft");
  await page.getByRole("button", { name: "Allow Escape" }).click();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.setViewportSize({ width: 430, height: 800 });
  await trigger.click();
  await expect(panel).toHaveAttribute("data-presentation", "sheet");
  await expect(input).toHaveValue("Retain this draft");
});

test("controller closes with a result and external Signal overrides remain live", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.getByRole("button", { name: "Open from code" }).click();
  await expect(page.locator("#adaptive-popover")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByLabel("Popup result")).toHaveText("close-press");
  await expect(page.locator("#adaptive-popover")).not.toHaveAttribute("data-ending-style", "");
  await page.getByRole("button", { name: "Override controlled state" }).click();
  await expect(page.locator("#signal-popover")).toBeVisible();
  await page.getByRole("button", { name: "Close signal settings" }).click();
  await expect(page.locator("#signal-popover")).toBeHidden();
  await page.getByRole("button", { name: "Open from code" }).click();
  await expect(page.locator("#adaptive-popover")).toBeVisible();
  await page
    .getByRole("button", { name: "Abort request" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(page.getByLabel("Popup result")).toHaveText("abort");
  await expect(page.locator("#adaptive-popover")).toBeHidden();
});

test("only explicit modal makes the background inert and traps focus", async ({ page }) => {
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const outside = page.getByRole("button", { name: "Outside action" });
  await page.getByRole("button", { name: "Edit settings" }).click();
  await expect(outside).not.toHaveAttribute("inert", "");
  await page.getByRole("button", { name: "Done" }).click();
  const trigger = page.getByRole("button", { name: "Open modal settings" });
  await trigger.click();
  const dialog = page.locator("#modal-popover");
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Modal draft" })).toBeFocused();
  expect(await outside.evaluate((element) => Boolean(element.closest("[inert]")))).toBe(true);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  const close = dialog.getByRole("button", { name: "Close modal settings" });
  await close.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Modal draft" })).toBeFocused();
  await close.click();
  await expect(dialog).toBeHidden();
  expect(await outside.evaluate((element) => Boolean(element.closest("[inert]")))).toBe(false);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  await expect(trigger).toBeFocused();
});

test("non-dismissible surfaces report dismissal attempts and unmount by default", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const trigger = page.getByRole("button", { name: "Open transient settings" });
  const panel = page.locator("#transient-popover");
  await expect(panel).toHaveCount(0);
  await trigger.click();
  const input = page.getByRole("textbox", { name: "Transient draft" });
  await input.fill("Temporary value");
  await page.keyboard.press("Escape");
  await expect(panel).toBeVisible();
  await expect(page.getByLabel("Dismiss attempts")).toHaveText("1");
  await page.getByRole("button", { name: "Close transient settings" }).click();
  await expect(panel).toHaveCount(0);
  await trigger.click();
  await expect(input).toHaveValue("");
});

test("shadow-root popovers position and return focus within their own root", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const host = page.locator("[data-shadow-popup]");
  const trigger = host.getByRole("button", { name: "Shadow settings" });
  const panel = host.locator("#shadow-popover");
  await trigger.click();
  await expect(panel).toHaveAttribute("data-presentation", "sheet");
  await expect(panel).toBeVisible();
  const input = host.getByRole("textbox", { name: "Shadow draft" });
  await input.fill("Shadow state");
  await input.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(input).toHaveValue("Shadow state");
});

test("content uses a separate anchor, offset and anchor width", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/canvas.html?story=popover-container");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.getByRole("button", { name: "Position against target" }).click();
  const panel = page.locator("#anchored-popover");
  await expect(panel).toBeVisible();
  await expect
    .poll(async () =>
      panel.evaluate((element) => {
        const anchor = document.querySelector("[data-position-anchor]")!.getBoundingClientRect();
        const popup = element.getBoundingClientRect();
        return Math.round(popup.top - anchor.bottom);
      }),
    )
    .toBe(12);
  await expect(panel).toHaveCSS("--anchor-width", "150px");
});

test("live presentation and modal signals update one open surface", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/canvas.html?story=popover-live-options");
  await page.getByRole("button", { name: "Open live options" }).click();
  const panel = page.locator("#live-options");
  const input = page.getByRole("textbox", { name: "Live draft" });
  await input.fill("Retained on option changes");
  await panel.evaluate((node) => {
    (node as HTMLElement).dataset.originalNode = "yes";
    (node as HTMLElement).style.setProperty("width", "260px", "important");
  });
  await page.getByRole("button", { name: "Use sheet" }).click();
  await expect(panel).toHaveAttribute("data-presentation", "sheet");
  await expect.poll(() => panel.evaluate((node: HTMLElement) => node.style.width)).toBe("100%");
  await expect(input).toHaveValue("Retained on option changes");
  await expect(panel).toHaveAttribute("data-original-node", "yes");
  await page.getByRole("button", { name: "Use popup" }).click();
  await expect(panel).toHaveAttribute("data-presentation", "popup");
  await expect.poll(() => panel.evaluate((node: HTMLElement) => node.style.width)).toBe("260px");
  expect(await panel.evaluate((node: HTMLElement) => node.style.getPropertyPriority("width"))).toBe(
    "important",
  );
  await page.getByRole("button", { name: "Enable modal" }).click();
  await expect(panel).toHaveAttribute("aria-modal", "true");
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  const outside = page.locator("button").filter({ hasText: "Live outside action" });
  expect(await outside.evaluate((node) => Boolean(node.closest("[inert]")))).toBe(true);
  await page.getByRole("button", { name: "Disable modal" }).click();
  await expect(panel).not.toHaveAttribute("aria-modal", "true");
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  expect(await outside.evaluate((node) => Boolean(node.closest("[inert]")))).toBe(false);
  await expect(panel).toHaveAttribute("data-original-node", "yes");
});

test("exit animation retains the tree, allows reopening, then unmounts", async ({ page }) => {
  await page.goto("/canvas.html?story=popover-live-options");
  const trigger = page.getByRole("button", { name: "Open live options" });
  const panel = page.locator("#live-options");
  await trigger.click();
  await page.getByRole("textbox", { name: "Live draft" }).fill("Exit draft");
  await page.getByRole("button", { name: "Close live options" }).click();
  await expect(panel).toHaveAttribute("data-ending-style", "");
  await expect(panel).toHaveAttribute("data-closed", "");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(panel).not.toHaveAttribute("data-ending-style", "");
  await expect(page.getByRole("textbox", { name: "Live draft" })).toHaveValue("Exit draft");
  await page.getByRole("button", { name: "Close live options" }).click();
  await expect(panel).toHaveCount(0);
});

test("reduced motion closes without waiting for exit animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=popover-live-options");
  await page.getByRole("button", { name: "Open live options" }).click();
  await page.getByRole("button", { name: "Close live options" }).click();
  await expect(page.locator("#live-options")).toHaveCount(0, { timeout: 200 });
});

test("controller positions at a virtual point and reanchors while open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/canvas.html?story=popover-live-options");
  await page.getByRole("button", { name: "Open at point" }).click();
  const panel = page.locator("#live-options");
  await expect.poll(async () => Math.round((await panel.boundingBox())?.x ?? -1)).toBe(350);
  await page.getByRole("button", { name: "Move to point" }).click();
  await expect.poll(async () => Math.round((await panel.boundingBox())?.x ?? -1)).toBe(500);
});

test("external controlled Signal closing settles a pending controller", async ({ page }) => {
  await page.goto("/canvas.html?story=popover-live-options");
  await page.getByRole("button", { name: "Open controlled from code" }).click();
  const panel = page.locator("#controlled-live");
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Override closed Signal" }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByLabel("Controlled result")).toHaveText("imperative");
});
