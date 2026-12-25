import { expect, test, type Locator, type Page } from "@playwright/test";

interface FieldPaint {
  borderColor: string;
  borderStyle: string;
  borderWidth: number;
  boxShadow: string;
  outlineStyle: string;
  outlineWidth: number;
  outlineColor: string;
}

const LONG_VALUE =
  "/workspace/meowland/packages/meowtail/components/long-value-for-ellipsis-and-scroll";

async function readPaint(control: Locator): Promise<FieldPaint> {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      borderColor: style.borderTopColor,
      borderStyle: style.borderTopStyle,
      borderWidth: Number.parseFloat(style.borderTopWidth),
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
      outlineColor: style.outlineColor,
    };
  });
}

function hasVisibleOutline(paint: FieldPaint): boolean {
  return (
    paint.outlineStyle !== "none" &&
    paint.outlineWidth > 0 &&
    paint.outlineColor !== "transparent" &&
    !paint.outlineColor.endsWith(", 0)") &&
    !paint.outlineColor.endsWith("/ 0)")
  );
}

async function markInvalid(control: Locator) {
  await control.evaluate((element) => {
    element.setAttribute("aria-invalid", "true");
    element.setAttribute("data-invalid", "");
  });
}

async function expectErrorBorder(control: Locator, errorBorder: string): Promise<FieldPaint> {
  const paint = await readPaint(control);
  expect(paint.boxShadow).toBe("none");
  expect(paint.borderStyle).not.toBe("none");
  expect(paint.borderWidth).toBeGreaterThan(0);
  expect(paint.borderColor).toBe(errorBorder);
  return paint;
}

async function expectInvalidTabSeparation(
  page: Page,
  first: Locator,
  second: Locator,
  restingControl: Locator,
  focusFirst: () => Promise<void>,
) {
  const restingBorder = (await readPaint(restingControl)).borderColor;
  await markInvalid(first);
  await markInvalid(second);
  await page.addStyleTag({ content: "* { box-shadow: none !important; }" });

  const errorBorder = (await readPaint(first)).borderColor;
  expect(errorBorder).not.toBe(restingBorder);
  expect((await readPaint(second)).borderColor).toBe(errorBorder);

  await focusFirst();
  await expect(first).toBeFocused();
  expect(await first.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  expect(hasVisibleOutline(await expectErrorBorder(first, errorBorder))).toBe(true);
  expect((await expectErrorBorder(second, errorBorder)).outlineStyle).toBe("none");

  await page.keyboard.press("Tab");
  await expect(second).toBeFocused();
  expect(await second.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  expect(hasVisibleOutline(await expectErrorBorder(second, errorBorder))).toBe(true);
  expect((await expectErrorBorder(first, errorBorder)).outlineStyle).toBe("none");

  await page.keyboard.press("Tab");
  await expect(first).not.toBeFocused();
  await expect(second).not.toBeFocused();
  expect((await expectErrorBorder(first, errorBorder)).outlineStyle).toBe("none");
  expect((await expectErrorBorder(second, errorBorder)).outlineStyle).toBe("none");
}

async function expectEditableEllipsisAndScroll(
  page: Page,
  input: Locator,
  closePopup?: () => Promise<void>,
) {
  await input.evaluate((element: HTMLInputElement) => {
    element.style.width = "180px";
  });
  await input.fill(LONG_VALUE);
  if (closePopup) await closePopup();
  await input.evaluate((element: HTMLInputElement) => {
    element.setSelectionRange(0, 0);
    element.scrollLeft = 0;
    element.blur();
  });
  await expect(input).not.toBeFocused();

  const unfocused = await input.evaluate((element: HTMLInputElement) => {
    const style = getComputedStyle(element);
    return {
      textOverflow: style.textOverflow,
      overflowX: style.overflowX,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollLeft: element.scrollLeft,
    };
  });
  expect(unfocused.scrollWidth).toBeGreaterThan(unfocused.clientWidth);
  expect(unfocused.overflowX).not.toBe("visible");
  expect(unfocused.textOverflow).toBe("ellipsis");
  expect(unfocused.scrollLeft).toBe(0);

  await input.focus();
  await expect(input).toBeFocused();
  await input.evaluate((element: HTMLInputElement) => {
    element.setSelectionRange(element.value.length, element.value.length);
  });
  await page.keyboard.type("!");
  await expect
    .poll(() => input.evaluate((element: HTMLInputElement) => element.scrollLeft))
    .toBeGreaterThan(0);

  const focused = await input.evaluate((element: HTMLInputElement) => {
    const style = getComputedStyle(element);
    return { textOverflow: style.textOverflow, overflowX: style.overflowX };
  });
  expect(focused.overflowX).not.toBe("visible");
  expect(focused.textOverflow).toBe("clip");
}

test("Input and Select keep error borders and separate Tab focus without box-shadow", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=form");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const name = page.getByRole("textbox", { name: "Connection name" });
  const host = page.getByRole("textbox", { name: "Host" });
  const region = page.getByRole("button", { name: /^Region/ });

  await expectInvalidTabSeparation(page, host, region, name, async () => {
    await name.focus();
    await page.keyboard.press("Tab");
  });
});

test("Select and Combobox keep error borders and separate Tab focus without box-shadow", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=positioned-anchor");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const select = page.locator("#anchor-select");
  const combobox = page.locator("#anchor-combobox");
  const autocomplete = page.locator("#anchor-autocomplete");

  await expectInvalidTabSeparation(page, select, combobox, autocomplete, async () => {
    await combobox.focus();
    await page.keyboard.press("Shift+Tab");
  });
});

test("Input and Combobox truncate when unfocused and scroll while editing", async ({ page }) => {
  await page.goto("/canvas.html?story=form");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await expectEditableEllipsisAndScroll(
    page,
    page.getByRole("textbox", { name: "Connection name" }),
  );

  await page.goto("/canvas.html?story=combobox");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const combobox = page.locator("#environment-input");
  await expectEditableEllipsisAndScroll(page, combobox, async () => {
    await page.keyboard.press("Escape");
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
  });
});

test("Select truncates a long selected value with ellipsis", async ({ page }) => {
  await page.goto("/canvas.html?story=choice-select-width");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const trigger = page.locator("#long-choice");
  const value = trigger.locator('[data-slot="select-value"]');
  await trigger.evaluate((element: HTMLElement) => {
    element.style.width = "180px";
  });

  const metrics = await value.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      textOverflow: style.textOverflow,
      overflowX: style.overflowX,
      whiteSpace: style.whiteSpace,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      triggerWidth: element.closest('[data-slot="select-trigger"]')!.getBoundingClientRect().width,
    };
  });
  expect(metrics.textOverflow).toBe("ellipsis");
  expect(metrics.overflowX).not.toBe("visible");
  expect(metrics.whiteSpace).toBe("nowrap");
  expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
  expect(metrics.triggerWidth).toBeLessThanOrEqual(181);
});
