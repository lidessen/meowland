import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { NumberInput, NumberInputControl } from "meowtail";
import { createMeowtail } from "meowtail/registry";

const numberFixture = Bun.build({
  entrypoints: [resolve(import.meta.dir, "number-input-edit.fixture.tsx")],
  target: "browser",
});

async function installNumberFixture(page: Page) {
  const compiled = await numberFixture;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host"></div><div id="shadow"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
}

test("refused numeric writes preserve the unfinished native draft", async ({ page }) => {
  await installNumberFixture(page);
  const input = page.getByRole("spinbutton", { name: "Controlled quantity" });
  const badInput = () => input.evaluate((element: HTMLInputElement) => element.validity.badInput);
  await input.fill("");
  await input.press("Minus");
  expect(await badInput()).toBe(true);
  await input.press("ArrowUp");
  await expect(page.getByLabel("Last proposal")).toHaveText(/^keyboard:/);
  expect(await badInput()).toBe(true);
  await page
    .getByRole("button", { name: "Try controller" })
    .evaluate((node: HTMLButtonElement) => node.click());
  await expect(page.getByLabel("Write result")).toHaveText("false");
  await expect(page.getByLabel("Last proposal")).toHaveText("programmatic:5");
  expect(await badInput()).toBe(true);
  await page
    .getByRole("button", { name: "Try agent" })
    .evaluate((node: HTMLButtonElement) => node.click());
  await expect(page.getByLabel("Write result")).toHaveText("refused");
  await expect(page.getByLabel("Last proposal")).toHaveText("agent:6");
  expect(await badInput()).toBe(true);
  await page
    .getByRole("button", { name: "Allow changes" })
    .evaluate((node: HTMLButtonElement) => node.click());
  await page
    .getByRole("button", { name: "Try controller" })
    .evaluate((node: HTMLButtonElement) => node.click());
  await expect(input).toHaveValue("5");
  expect(await badInput()).toBe(false);
});

test("a shadow form reset restores both the native field and the controller", async ({ page }) => {
  await installNumberFixture(page);
  const input = page.getByRole("spinbutton", { name: "Shadow quantity" });
  const read = page.getByRole("button", { name: "Read quantity" });
  await input.fill("8");
  await input.press("Tab");
  await read.click();
  await expect(page.getByLabel("Shadow value")).toHaveText("8");
  await page.getByRole("button", { name: "Reset shadow form" }).click();
  await expect(input).toHaveValue("2");
  await read.click();
  await expect(page.getByLabel("Shadow value")).toHaveText("2");
});

test("number input commits native drafts and resets its external form", async ({ page }) => {
  await page.goto("/canvas.html?story=numeric-controls");
  const input = page.getByRole("spinbutton", { name: "Quantity", exact: true });
  const form = page.locator("#numeric-form");
  await page.getByText("Quantity", { exact: true }).click();
  await expect(input).toBeFocused();
  await input.fill("8.7");
  expect(await input.evaluate((node: HTMLInputElement) => node.validity.stepMismatch)).toBe(true);
  await input.press("Tab");
  await expect(input).toHaveValue("9");
  await expect(page.locator("#number-events")).toContainText("commit:9");
  expect(await form.evaluate((node: HTMLFormElement) => new FormData(node).get("quantity"))).toBe(
    "9",
  );
  await input.fill("");
  await input.press("Tab");
  await expect(input).toHaveValue("");
  expect(await input.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
  await page.getByRole("button", { name: "Reset numeric form" }).click();
  await expect(input).toHaveValue("2");
  const offset = page.getByRole("spinbutton", { name: "Fractional offset" });
  await offset.fill("1.2");
  await offset.press("Tab");
  await expect(offset).toHaveValue("1.5");
  expect(await offset.evaluate((node: HTMLInputElement) => node.validity.valid)).toBe(true);
  const numberRoot = input.locator('xpath=ancestor::*[@data-slot="number-input"]');
  const increase = numberRoot.getByRole("button", { name: "Increase" });
  await increase.focus();
  await page.keyboard.press("Space");
  await expect(input).toHaveValue("3");
  await expect(page.locator("#number-events")).toHaveText("commit:3:keyboard:increment-press");
  await input.focus();
  await page.keyboard.press("ArrowUp");
  await expect(input).toHaveValue("4");
  await expect(page.locator("#number-events")).toHaveText("commit:4:keyboard:control-commit");
  await input.fill("");
  await input.press("Minus");
  expect(await input.evaluate((node: HTMLInputElement) => node.validity.badInput)).toBe(true);
  await expect(page.locator("#number-events")).toHaveText("commit:4:keyboard:control-commit");
  await input.press("Tab");
  await expect(page.locator("#number-events")).toHaveText("commit:4:keyboard:control-commit");
});

test("range keyboard and pointer commits match its value in both directions", async ({ page }) => {
  await page.goto("/canvas.html?story=numeric-controls");
  const ltr = page.getByRole("slider", { name: "Range", exact: true });
  const rtl = page.getByRole("slider", { name: "Right to left range" });
  const events = page.locator("#slider-events");
  await ltr.focus();
  await page.keyboard.press("ArrowRight");
  await expect(ltr).toHaveValue("25");
  await expect(events).toHaveText("commit:25:keyboard");
  await expect(page.locator("#slider-commit-count")).toHaveText("1");
  const a = (await ltr.boundingBox())!;
  await page.mouse.move(a.x + a.width * 0.25, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width * 0.8, a.y + a.height / 2, { steps: 5 });
  await page.mouse.up();
  const ltrValue = Number(await ltr.inputValue());
  expect(ltrValue).toBeGreaterThan(65);
  await expect(events).toHaveText(`commit:${ltrValue}:mouse`);
  await expect(page.locator("#slider-commit-count")).toHaveText("2");
  await page.mouse.move(a.x + a.width * 0.8, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width * 0.3, a.y + a.height * 3, { steps: 5 });
  await page.mouse.up();
  const outsideValue = Number(await ltr.inputValue());
  expect(outsideValue).toBeLessThan(ltrValue);
  await expect(events).toHaveText(`commit:${outsideValue}:mouse`);
  const b = (await rtl.boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.2, b.y + b.height / 2);
  expect(Number(await rtl.inputValue())).toBeGreaterThan(65);
  const coords = await rtl.evaluate((input: HTMLInputElement) => {
    const root = input.closest('[data-slot="slider"]')!;
    const track = root.querySelector('[data-slot="slider-track"]')!.getBoundingClientRect();
    const thumb = root.querySelector('[data-slot="slider-thumb"]')!.getBoundingClientRect();
    return { track, thumb };
  });
  expect(coords.thumb.x + coords.thumb.width / 2).toBeLessThan(
    coords.track.x + coords.track.width / 2,
  );
  const rtlBefore = Number(await rtl.inputValue());
  await rtl.focus();
  await page.keyboard.press("ArrowLeft");
  expect(Number(await rtl.inputValue())).toBeGreaterThan(rtlBefore);
  await page.getByRole("button", { name: "Toggle range readonly" }).click();
  const before = await ltr.inputValue();
  await ltr.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(ltr).toHaveValue(before);
  await page.mouse.click(a.x + a.width * 0.1, a.y + a.height / 2);
  await expect(ltr).toHaveValue(before);
  expect(
    await page
      .locator("#numeric-form")
      .evaluate((node: HTMLFormElement) => new FormData(node).get("range")),
  ).toBe(before);
  await page
    .locator("#try-disabled-numeric")
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator("#fieldset-result")).toHaveText("false:false");
});

test("native number markup validates and submits without script", async ({ browser }) => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    h(NumberInput, {
      id: "n",
      name: "n",
      required: true,
      min: 1,
      max: 3,
      step: 1,
      defaultValue: 2,
      children: h(NumberInputControl, {}),
    }),
  );
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.setContent(`<form><label for="n">Number</label>${html}</form>`);
    const input = page.getByRole("spinbutton", { name: "Number" });
    await expect(input).toHaveValue("2");
    const form = page.locator("form");
    expect(
      await form.evaluate((node: HTMLFormElement) => ({
        valid: node.checkValidity(),
        value: new FormData(node).get("n"),
      })),
    ).toEqual({ valid: true, value: "2" });
    await input.fill("5");
    expect(await form.evaluate((node: HTMLFormElement) => node.checkValidity())).toBe(false);
  } finally {
    await context.close();
  }
});

test("touch commits the same value as the range and submitted form", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 700 },
  });
  try {
    const page = await context.newPage();
    await page.goto("/canvas.html?story=numeric-controls");
    const slider = page.getByRole("slider", { name: "Range", exact: true });
    await slider.tap({ position: { x: 180, y: 15 } });
    const value = await slider.inputValue();
    expect(Number(value)).toBeGreaterThan(40);
    await expect(page.locator("#slider-events")).toHaveText(`commit:${value}:touch`);
    await expect(page.locator("#slider-commit-count")).toHaveText("1");
    expect(
      await page
        .locator("#numeric-form")
        .evaluate((node: HTMLFormElement) => new FormData(node).get("range")),
    ).toBe(value);
  } finally {
    await context.close();
  }
});
