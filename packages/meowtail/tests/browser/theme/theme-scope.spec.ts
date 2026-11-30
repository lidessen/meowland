import { expect, test } from "@playwright/test";
import { defineOptions, defineTokens, themeAttributes } from "meowcss";
import { css, defineTheme, parts } from "meowcss/meowjsx";
import type { Button } from "meowtail";

test("a theme stops at a foreign boundary and resumes at a nested theme root", async ({ page }) => {
  const options = defineOptions("scope-test", { density: ["compact", "normal"] });
  const buttonOptions = defineOptions("scope-button", { size: ["small", "large"] });
  const tokens = defineTokens("scope-test", {
    ink: ["rgb(10, 20, 30)", "rgb(190, 200, 210)"],
  });
  const buttonTokens = defineTokens("scope-button", {
    padding: buttonOptions.by.size(["7px", "13px"]),
  });
  const button = parts<typeof Button>("button");
  const theme = defineTheme({
    options,
    defaults: { scheme: "light", density: "normal" },
    tokens: [tokens, { at: button.root, values: buttonTokens }],
    styles: css`
      ${button.root} {
        color: ${tokens.ink};
        padding: ${buttonTokens.padding};
      }
    `,
  });
  const outer = themeAttributes(theme, options.select({ scheme: "light" }));
  const inner = themeAttributes(theme, options.select({ scheme: "dark" }));
  const attributes = (values: Record<string, string>) =>
    Object.entries(values)
      .map(([name, value]) => `${name}="${value}"`)
      .join(" ");
  await page.setContent(`
    <style>${theme.cssText}</style>
    <main id="outer" data-slot="button" data-option-scope-button-size="small" ${attributes(outer)}>
      <button id="part" data-slot="button" data-option-scope-button-size="large">Part</button>
      <button id="composed" data-slot="popover-trigger" data-meowcss-part="button" data-option-scope-button-size="large">Composed</button>
      <section data-meowcss-boundary>
        <button id="foreign" data-slot="button" data-option-scope-button-size="large">Foreign</button>
        <button id="foreign-composed" data-slot="popover-trigger" data-meowcss-part="button" data-option-scope-button-size="large">Foreign composed</button>
        <div id="inner" data-slot="popover-trigger" data-meowcss-part="button" data-option-scope-button-size="small" ${attributes(inner)}>
          <button id="nested" data-slot="button" data-option-scope-button-size="large">Nested</button>
        </div>
      </section>
    </main>
  `);

  await expect(page.locator("#outer")).toHaveCSS("padding", "7px");
  await expect(page.locator("#part")).toHaveCSS("padding", "13px");
  await expect(page.locator("#composed")).toHaveCSS("padding", "13px");
  await expect(page.locator("#foreign")).not.toHaveCSS("padding", "13px");
  await expect(page.locator("#foreign-composed")).not.toHaveCSS("padding", "13px");
  await expect(page.locator("#inner")).toHaveCSS("padding", "7px");
  await expect(page.locator("#nested")).toHaveCSS("padding", "13px");
  await expect(page.locator("#nested")).toHaveCSS("color", "rgb(190, 200, 210)");
});

test("the delivered Meowtail theme leaves a foreign component subtree alone", async ({ page }) => {
  await page.goto("/canvas.html?story=layout-composition");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const root = page.locator('[data-meowcss-theme="meowtail"]').last();
  await root.evaluate((element) => {
    const test = document.createElement("div");
    test.innerHTML = `
      <div id="scope-owned" data-slot="button">Owned</div>
      <div data-meowcss-boundary><div id="scope-foreign" data-slot="button">Foreign</div></div>
    `;
    element.append(test);
  });

  await expect(page.locator("#scope-owned")).toHaveCSS("display", "inline-flex");
  await expect(page.locator("#scope-foreign")).toHaveCSS("display", "block");
});
