import { expect, test } from "@playwright/test";
import { fullTabKey } from "../keyboard";

test.describe("touch button sizes", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test(`DeepSeek controls preserve three distinct sizes on touch screens`, async ({ page }) => {
    await page.goto("/canvas.html?story=design-language");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const heights = [];
    for (const name of ["Small", "Default", "Large"]) {
      const bounds = await page.getByRole("button", { name, exact: true }).boundingBox();
      expect(bounds).not.toBeNull();
      heights.push(bounds!.height);
    }
    expect(heights[0]).toBeLessThan(heights[1]!);
    expect(heights[1]).toBeLessThan(heights[2]!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
});

for (const scheme of ["light", "dark"]) {
  test(`DeepSeek ${scheme} disabled quiet actions preserve their unfilled hierarchy`, async ({
    page,
  }) => {
    await page.goto("/canvas.html?story=actions-matrix");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption(scheme);
    await page.mouse.move(0, 0);
    for (const selector of [
      '[data-slot="button"][data-option-button-variant="quiet"]',
      '[data-slot="button"][data-option-button-size^="icon"]',
    ]) {
      const enabled = page.locator(`${selector}:not(:disabled)`).first();
      const disabled = page.locator(`${selector}:disabled`).first();
      await expect(enabled).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(disabled).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(disabled).toHaveCSS("box-shadow", "none");
      const enabledOpacity = await enabled.evaluate((element) =>
        Number(getComputedStyle(element).opacity),
      );
      const disabledOpacity = await disabled.evaluate((element) =>
        Number(getComputedStyle(element).opacity),
      );
      expect(disabledOpacity).toBeGreaterThan(0);
      expect(disabledOpacity).toBeLessThan(enabledOpacity);
      await disabled.hover();
      await expect(disabled).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    }
    // Outline is a hairline-edged control on the raised surface: disabling dims it
    // (opacity) without changing which surface it sits on.
    const outline = '[data-slot="button"][data-option-button-variant="outline"]';
    const outlineSurface = await page
      .locator(`${outline}:not(:disabled)`)
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(outlineSurface).not.toBe("rgba(0, 0, 0, 0)");
    await expect(page.locator(`${outline}:disabled`).first()).toHaveCSS(
      "background-color",
      outlineSurface,
    );
    const outlineOpacity = await page
      .locator(`${outline}:not(:disabled)`)
      .first()
      .evaluate((element) => Number(getComputedStyle(element).opacity));
    const disabledOutlineOpacity = await page
      .locator(`${outline}:disabled`)
      .first()
      .evaluate((element) => Number(getComputedStyle(element).opacity));
    expect(disabledOutlineOpacity).toBeGreaterThan(0);
    expect(disabledOutlineOpacity).toBeLessThan(outlineOpacity);
    for (const tone of ["neutral", "danger"])
      await expect(
        page
          .locator(
            `[data-slot="button"][data-option-button-variant="solid"][data-option-button-tone="${tone}"]:disabled`,
          )
          .first(),
      ).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test(`DeepSeek ${scheme} composer distinguishes pointer interest from keyboard focus`, async ({
    page,
  }) => {
    await page.goto("/canvas.html?story=design-language");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption(scheme);

    const selected = page.locator('[data-slot="sidebar-menu-button"][aria-current="page"]');
    const selectedSurface = await selected.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    await selected.hover();
    await expect(selected).toHaveAttribute("aria-current", "page");
    await expect(selected).toHaveCSS("background-color", selectedSurface);

    const input = page.getByRole("textbox", { name: "Message", exact: true });
    const composer = page.locator('[data-slot="prompt-input"]');
    const surface = composer.locator('[data-slot="prompt-input-surface"]');
    await input.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await surface.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
    });
    const restingShadow = await surface.evaluate((element) => getComputedStyle(element).boxShadow);
    await input.hover();
    await surface.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
    });
    await expect
      .poll(() => surface.evaluate((element) => getComputedStyle(element).boxShadow))
      .toBe(restingShadow);
    await expect(surface).toHaveCSS("outline-style", "none");
    // Approach the input through the keyboard, rather than relying on mouse
    // focus heuristics for text controls.
    await input.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Keep this edit");
    await expect(input).toBeFocused();
    await expect(surface).toHaveCSS("outline-style", "solid");
    await expect(composer).toHaveCSS("outline-style", "none");
    expect(
      await surface.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          element.matches(":has(textarea:focus-visible)") &&
          style.outlineStyle !== "none" &&
          parseFloat(style.outlineWidth) > 0 &&
          style.outlineColor !== "rgba(0, 0, 0, 0)"
        );
      }),
    ).toBe(true);
    await page.mouse.move(0, 0);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("Keep this edit");
    await page.keyboard.press("Tab");
    await expect(input).not.toBeFocused();
    await expect(surface).toHaveCSS("outline-style", "none");
  });

  test(`Studio ${scheme} buttons expose keyboard focus and disabled controls remain inert`, async ({
    page,
    browserName,
  }) => {
    await page.goto("/canvas.html?story=buttons");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const appearance = page.getByRole("combobox", { name: "Appearance", exact: true });
    await appearance.selectOption(scheme);
    await appearance.focus();
    await page.keyboard.press(fullTabKey(browserName));
    const save = page.getByRole("button", { name: "Save changes", exact: true });
    await expect(save).toBeFocused();
    expect(
      await save.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          element.matches(":focus-visible") &&
          style.outlineStyle !== "none" &&
          parseFloat(style.outlineWidth) > 0
        );
      }),
    ).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-feedback]")).toHaveText("Saved the local sample.");
    await page.getByRole("button", { name: "Continue editing", exact: true }).focus();
    await page.keyboard.press(fullTabKey(browserName));
    await expect(
      page.getByRole("button", { name: "Discard local draft", exact: true }),
    ).toBeFocused();

    const disabled = page.locator("button:disabled");
    await expect(disabled).toHaveCount(4);
    await disabled.evaluateAll((elements) => {
      document.documentElement.dataset.disabledActivations = "0";
      for (const element of elements)
        element.addEventListener("click", () => {
          document.documentElement.dataset.disabledActivations = String(
            Number(document.documentElement.dataset.disabledActivations) + 1,
          );
        });
    });
    for (const button of await disabled.all()) {
      await page.mouse.move(0, 0);
      // Theme switching itself can animate the surface; compare settled states,
      // not a frame from the preceding appearance transition.
      await button.evaluate(async (element) => {
        await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
      });
      const initial = await button.evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.backgroundColor, style.color, style.boxShadow];
      });
      await button.hover();
      await button.evaluate(async (element) => {
        await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
      });
      expect(
        await button.evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.backgroundColor, style.color, style.boxShadow];
        }),
      ).toEqual(initial);
      const bounds = await button.boundingBox();
      expect(bounds).not.toBeNull();
      await page.mouse.click(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
      await expect(button).not.toBeFocused();
    }
    await expect(page.locator("html")).toHaveAttribute("data-disabled-activations", "0");
    await expect(page.locator("[data-feedback]")).toHaveText("Saved the local sample.");
  });
}
