import { expect, test } from "@playwright/test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Combobox, ComboboxInput, ComboboxContent, ComboboxList } from "meowtail";
import { createMeowtail } from "meowtail/registry";

test("only a confirmed available choice participates in native form validation", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=combobox");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const input = page.getByRole("combobox", { name: "Environment" });
  await page.getByText("Environment", { exact: true }).click();
  await expect(input).toBeFocused();
  const form = page.locator("#combobox-form");
  const status = () =>
    form.evaluate((node: HTMLFormElement) => ({
      valid: node.checkValidity(),
      value: new FormData(node).get("environment"),
      has: new FormData(node).has("environment"),
    }));
  expect(await status()).toEqual({ valid: false, value: null, has: false });
  await input.fill("draft");
  expect(await status()).toEqual({ valid: false, value: null, has: false });
  await page.getByRole("option", { name: "Default environment" }).click();
  await expect(input).toHaveValue("Default environment");
  expect(await status()).toEqual({ valid: true, value: "", has: true });
  await input.fill("unconfirmed");
  expect(await status()).toEqual({ valid: false, value: null, has: false });
  await page.getByRole("option", { name: "Development" }).click();
  await expect.poll(status).toEqual({ valid: true, value: "dev", has: true });
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(input).toHaveValue("Development");
  await expect.poll(status).toEqual({ valid: true, value: "dev", has: true });
  await page.getByRole("button", { name: "Remove development" }).click();
  await expect(input).toHaveValue("Development");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect.poll(status).toEqual({ valid: false, value: null, has: false });
});

test("pressing the trigger twice opens then closes the list", async ({ page }) => {
  await page.goto("/canvas.html?story=combobox");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const input = page.getByRole("combobox", { name: "Environment" });
  const trigger = page.getByRole("button", { name: "Show environment options" });
  const listbox = page.getByRole("listbox");
  await trigger.click();
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await expect(listbox).toBeVisible();
  await trigger.click();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(listbox).toBeHidden();
});

test("shifted selection keys extend the text selection in the editable input", async ({ page }) => {
  await page.goto("/canvas.html?story=combobox");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const input = page.getByRole("combobox", { name: "Environment" });
  const selection = () =>
    input.evaluate((node: HTMLInputElement) => ({
      start: node.selectionStart,
      end: node.selectionEnd,
    }));

  await input.fill("dev");
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  const highlighted = await input.getAttribute("aria-activedescendant");
  await expect(input).toBeFocused();

  // Shift+Home extends the selection to the start instead of moving the highlight.
  await page.keyboard.press("Shift+Home");
  expect(await selection()).toEqual({ start: 0, end: 3 });
  await expect(input).toHaveAttribute("aria-activedescendant", highlighted!);

  // Shift+End extends the selection back over the whole text.
  await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(0, 0));
  await page.keyboard.press("Shift+End");
  expect(await selection()).toEqual({ start: 0, end: 3 });
  await expect(input).toHaveAttribute("aria-activedescendant", highlighted!);

  // Closed: Shift+ArrowUp stays the input's native selection key, so the list stays closed.
  await page.keyboard.press("Escape");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(3, 3));
  await page.keyboard.press("Shift+ArrowUp");
  expect(await selection()).toEqual({ start: 0, end: 3 });
  await expect(input).toHaveAttribute("aria-expanded", "false");

  // Meta+Arrow keeps the native caret motion and never opens the list.
  await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(0, 0));
  await page.keyboard.press("Meta+ArrowDown");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(input).not.toHaveAttribute("aria-activedescendant");
});

test("static output gives a native fallback without scripts, including an empty key", async ({
  browser,
}) => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    h(Combobox, {
      id: "choice",
      name: "choice",
      required: true,
      items: [
        { value: "", label: "Empty key" },
        { value: "one", label: "First" },
      ],
      children: [h(ComboboxInput, {}), h(ComboboxContent, { children: h(ComboboxList, {}) })],
    }),
  );
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.setContent(`<form><label for="choice">Choice</label>${html}</form>`);
    const select = page.getByLabel("Choice");
    await expect(select).toBeVisible();
    await expect(select).toHaveJSProperty("tagName", "SELECT");
    const form = page.locator("form");
    expect(
      await form.evaluate((node: HTMLFormElement) => ({
        valid: node.checkValidity(),
        has: new FormData(node).has("choice"),
      })),
    ).toEqual({ valid: false, has: false });
    await select.evaluate((node: HTMLSelectElement) => {
      node.selectedIndex = 1;
    });
    expect(
      await form.evaluate((node: HTMLFormElement) => ({
        valid: node.checkValidity(),
        value: new FormData(node).get("choice"),
      })),
    ).toEqual({ valid: true, value: "" });
  } finally {
    await context.close();
  }
});

test("a readonly static fallback submits its confirmed value without accepting edits", async ({
  browser,
}) => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    h(Combobox, {
      id: "choice",
      name: "choice",
      readOnly: true,
      defaultValue: "one",
      items: [{ value: "one", label: "First" }],
      children: [h(ComboboxInput, {}), h(ComboboxContent, { children: h(ComboboxList, {}) })],
    }),
  );
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.setContent(`<form><label for="choice">Choice</label>${html}</form>`);
    await expect(page.getByLabel("Choice")).toBeDisabled();
    expect(
      await page
        .locator("form")
        .evaluate((node: HTMLFormElement) => new FormData(node).get("choice")),
    ).toBe("one");
  } finally {
    await context.close();
  }
});
