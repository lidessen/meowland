import { expect, test } from "@playwright/test";

test("selection shortcuts activate only the current list and preserve keyboard details", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=positioned-anchor");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const receipt = page.locator("#shortcut-receipt");
  await page.keyboard.press("ControlOrMeta+l");
  await expect(receipt).toBeEmpty();

  await page.keyboard.press("ControlOrMeta+j");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+l");
  await expect(receipt).toHaveText("select:available:keyboard");

  await page.keyboard.press("ControlOrMeta+b");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.locator("#anchor-combobox")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+l");
  await expect(receipt).toHaveText("combobox:available:keyboard");

  const autocomplete = page.locator("#anchor-autocomplete");
  await autocomplete.click();
  await expect(autocomplete).toBeFocused();
  await autocomplete.pressSequentially("av");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+l");
  await expect(receipt).toHaveText("autocomplete:available:keyboard");
});

test("shortcuts respect layers, editing, disabled state and cleanup", async ({ page }) => {
  await page.goto("/canvas.html?story=shortcuts-v2");
  const writing = page.getByLabel("Writing");
  const palette = page.getByRole("dialog", { name: "Command palette" });
  await writing.fill("draft");
  const ignored = await page.evaluate(() => {
    const root = document.createElement("div");
    document.body.append(root);
    const input = document.createElement("input");
    root.attachShadow({ mode: "open" }).append(input);
    const apple = /Mac|iPhone|iPad/.test(navigator.platform);
    return [
      new KeyboardEvent("keydown", {
        key: "k",
        bubbles: true,
        composed: true,
        cancelable: true,
        isComposing: true,
        metaKey: apple,
        ctrlKey: !apple,
      }),
      new KeyboardEvent("keydown", {
        key: "k",
        bubbles: true,
        composed: true,
        cancelable: true,
        repeat: true,
        metaKey: apple,
        ctrlKey: !apple,
      }),
      new KeyboardEvent("keydown", { key: "c", bubbles: true, composed: true, cancelable: true }),
    ].map((event) => input.dispatchEvent(event));
  });
  expect(ignored).toEqual([true, true, true]);
  await page.locator("#native-open").click();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(palette).not.toBeVisible();
  await page.locator("#native-close").click();
  await writing.focus();
  await writing.press("ControlOrMeta+k");
  await expect(palette).toBeVisible();
  const search = palette.getByRole("combobox");
  await search.press("c");
  await expect(search).toHaveValue("c");
  await expect(page.locator("#receipt")).toHaveText("none");
  await search.fill("does not match");
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.locator("#receipt")).toHaveText("none");
  await search.fill("");
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.locator("#receipt")).toHaveText("save:keyboard");
  await expect(palette).not.toBeVisible();
  await page.keyboard.press("ControlOrMeta+m");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.locator("#receipt")).toHaveText("menu:keyboard");
  await page.keyboard.press("ControlOrMeta+m");
  await page.keyboard.press("ControlOrMeta+d");
  await expect(page.locator("#receipt")).toHaveText("menu:keyboard");
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+j");
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.locator("#receipt")).toHaveText("other:keyboard");
  await page.keyboard.press("ControlOrMeta+g");
  await expect(page.locator("#receipt")).toHaveText("first");
  await page.locator("#disable-first").click();
  await page.keyboard.press("ControlOrMeta+g");
  await expect(page.locator("#receipt")).toHaveText("second");
  await page.locator("#unmount").click();
  await writing.focus();
  await writing.press("ControlOrMeta+k");
  await expect(palette).toHaveCount(0);
  await expect(writing).toHaveValue("draft");
});
