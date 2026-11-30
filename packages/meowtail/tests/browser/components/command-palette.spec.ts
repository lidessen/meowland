import { expect, test } from "@playwright/test";

test("command palette filters, runs with Enter and returns focus to the opener", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-palette");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const opener = page.getByRole("button", { name: "Open command palette" });
  await opener.click();

  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const search = dialog.getByRole("combobox", { name: "Search commands" });
  await expect(search).toBeFocused();
  const options = dialog.getByRole("option");
  await expect(options).toHaveCount(7);
  // The first enabled match is active.
  await expect(dialog.getByRole("option", { name: /New conversation/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(dialog.getByRole("group", { name: "Workspace" })).toBeVisible();

  // Every term must match; keywords count.
  await search.fill("open work");
  await expect(dialog.getByRole("option", { name: /Open file/ })).toBeVisible();
  await expect(dialog.getByRole("option", { name: /Open terminal/ })).toBeVisible();
  await expect(dialog.getByRole("group", { name: "View" })).toBeHidden();
  await expect(dialog.locator('[data-slot="command-palette-count"]')).toHaveText("2 commands");
  await search.fill("shell");
  await expect(dialog.getByRole("option", { name: /Open terminal/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Ran Open terminal.")).toBeVisible();
  await expect(opener).toBeFocused();
});

test("command palette skips disabled commands, wraps and reopens with an empty query", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-palette");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.getByRole("button", { name: "Open command palette" }).focus();
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const search = dialog.getByRole("combobox", { name: "Search commands" });
  await expect(search).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  // "Stop the running reply" is disabled and skipped.
  await expect(dialog.getByRole("option", { name: /Open file/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(dialog.getByRole("option", { name: /Toggle side panel/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await search.fill("zzz");
  await expect(dialog.getByText("No matching commands")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("No command run yet.")).toBeVisible();
  await page.getByRole("button", { name: "Open command palette" }).click();
  await expect(search).toHaveValue("");
  await expect(dialog.getByRole("option")).toHaveCount(7);
  // A pointer choice runs too.
  await dialog.getByRole("option", { name: /Reload workspace/ }).click();
  await expect(page.getByText("Ran Reload workspace.")).toBeVisible();
});

test("a close veto keeps one completed action visible and never replays it", async ({ page }) => {
  await page.goto("/canvas.html?story=command-palette-v2");
  await page.getByRole("button", { name: "Toggle refusal" }).click();
  const trigger = page.getByRole("button", { name: "Open command work" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await dialog.getByRole("option", { name: "Save document" }).click();
  await expect(page.getByLabel("Run count")).toHaveText("1");
  await expect(page.getByLabel("Run receipt")).toHaveText("success:mouse");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel("Run count")).toHaveText("1");
  await page.locator("#toggle-refusal").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel("Run count")).toHaveText("1");
});

test("pending commands do not repeat; rejection keeps focus and announces a live label", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-palette-v2");
  await page.getByRole("button", { name: "Open command work" }).click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const search = dialog.getByRole("combobox", { name: "Search commands" });
  await dialog.getByRole("option", { name: "Fail action" }).click();
  await expect(dialog).toHaveAttribute("aria-busy", "true");
  await expect(dialog.getByRole("option", { name: "Fail action" })).toHaveAttribute(
    "data-pending",
    "",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Run count")).toHaveText("1");
  await page.locator("#change-labels").evaluate((node: HTMLElement) => node.click());
  await expect(dialog.getByRole("combobox", { name: "Find work" })).toBeFocused();
  await page.locator("#reject-command").evaluate((node: HTMLElement) => node.click());
  await expect(dialog.locator("[data-meowtail-announcer] [role=alert]")).toHaveText(
    "Action did not finish.",
  );
  await expect(dialog.getByRole("option", { name: "Fail action" })).toHaveAttribute(
    "data-error",
    "",
  );
  await expect(dialog).toBeVisible();
  await expect(search).toHaveCount(0);
});

test("action cancellation and late success after reopening do not close the new session", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-palette-v2");
  const trigger = page.getByRole("button", { name: "Open command work" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await page.keyboard.press("Control+Enter");
  await expect(page.getByLabel("Run count")).toHaveText("0");
  await dialog.getByRole("option", { name: "Cancel action" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("option", { name: "Wait for action" }).click();
  await expect(dialog).toHaveAttribute("aria-busy", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.locator("#resolve-command").evaluate((node: HTMLElement) => node.click());
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toHaveAttribute("aria-busy", "true");
  await expect(page.getByLabel("Run count")).toHaveText("2");
});

test("live items reconcile disabled and duplicate ids while the palette stays open", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-palette-v2");
  await page.getByRole("button", { name: "Open command work" }).click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await page.locator("#update-actions").evaluate((node: HTMLElement) => node.click());
  await expect(dialog.getByRole("option", { name: "New action" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const disabled = dialog.getByRole("option", { name: /Save document/ });
  await expect(disabled).toHaveAttribute("aria-disabled", "true");
  await expect(disabled.locator('[data-slot="command-palette-icon"]')).toBeVisible();
  await expect(disabled.locator("kbd")).toHaveText("X");
  await expect(dialog.getByRole("option", { name: /Duplicate/ })).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Run receipt")).toHaveText("new:keyboard");
  await expect(dialog).toHaveCount(0);
});

test("a late result after unmount has no effect or error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/canvas.html?story=command-palette-v2");
  await page.getByRole("button", { name: "Open command work" }).click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await dialog.getByRole("option", { name: "Wait for action" }).click();
  await expect(dialog).toHaveAttribute("aria-busy", "true");
  await page.locator("#unmount-palette").evaluate((node: HTMLElement) => node.click());
  await expect(dialog).toHaveCount(0);
  await page.locator("#resolve-command").evaluate((node: HTMLElement) => node.click());
  await expect(page.getByLabel("Run count")).toHaveText("1");
  expect(errors).toEqual([]);
});

test("the field-shaped command trigger preserves the dialog trigger focus contract", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=command-trigger");
  const trigger = page.getByRole("button", { name: "Search or run a command" });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test.describe("touch", () => {
  test.use({ hasTouch: true });
  test("a touched command reports its source and closes", async ({ page }) => {
    await page.goto("/canvas.html?story=command-palette-v2");
    await page.getByRole("button", { name: "Open command work" }).tap();
    await page
      .getByRole("dialog", { name: "Command palette" })
      .getByRole("option", { name: "Save document" })
      .tap();
    await expect(page.getByLabel("Run receipt")).toHaveText("success:touch");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toHaveCount(0);
  });
});

test("a short mobile viewport keeps the search and last command reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 330 });
  await page.goto("/canvas.html?story=command-palette");
  await page.getByRole("button", { name: "Open command palette" }).click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const search = dialog.getByRole("combobox", { name: "Search commands" });
  await expect(search).toBeFocused();
  await page.keyboard.press("End");
  const last = dialog.getByRole("option", { name: /Toggle side panel/ });
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(last).toBeInViewport();
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(330);
});

test("a late rejection is not announced in a later palette session", async ({ page }) => {
  await page.goto("/canvas.html?story=command-palette-v2");
  const trigger = page.getByRole("button", { name: "Open command work" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await dialog.getByRole("option", { name: "Fail action" }).click();
  await expect(dialog).toHaveAttribute("aria-busy", "true");
  await page.keyboard.press("Escape");
  await trigger.click();
  await page.locator("#reject-command").evaluate((node: HTMLElement) => node.click());
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("[data-meowtail-announcer] [role=alert]")).toHaveText("");
  await expect(dialog.getByRole("option", { name: "Fail action" })).not.toHaveAttribute(
    "data-error",
    "",
  );
});
