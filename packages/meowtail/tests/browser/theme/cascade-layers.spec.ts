import { expect, test } from "@playwright/test";
import { css, defineOptions, defineTheme, defineTokens, themeAttributes } from "meowcss";
import { compile } from "tailwindcss";
import { tailwindInput } from "../../../src/tailwind/index";
import { tailwindThemeCss } from "../../../src/web/tailwind-theme.generated";

test("layered utilities beat theme defaults while unlayered host rules keep precedence", async ({
  page,
}) => {
  const compiler = await compile(
    tailwindInput.replace("@tailwind utilities;", "@layer utilities { @tailwind utilities; }"),
    {
      async loadStylesheet(id) {
        if (id !== "tailwindcss/theme.css") throw new Error(`Unexpected stylesheet: ${id}`);
        return { path: id, base: "", content: tailwindThemeCss };
      },
    },
  );
  const options = defineOptions("layer-probe", {});
  const tokens = defineTokens("layer-probe", { padding: "14px" });
  const theme = defineTheme({
    options,
    defaults: { scheme: "light" },
    tokens: [tokens],
    styles: css`
      :where([data-slot="button"], :scope[data-slot="button"]) {
        padding: ${tokens.padding};
      }
      [data-slot="button"][data-variant="large"] {
        padding: 33px;
      }
    `,
  });
  const attributes = Object.entries(themeAttributes(theme))
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");
  const stylesheet = `
    @layer theme, base, meowtail, utilities;
    @layer base { button { padding: 37px; } }
    @layer meowtail { ${theme.cssText} }
    ${compiler.build(["p-1"])}
  `;
  const content = `
    <main ${attributes}>
      <button id="regular" data-slot="button">Regular</button>
      <button id="utility" class="p-1" data-slot="button" data-variant="large">Utility</button>
      <section data-meowcss-boundary>
        <button id="foreign" data-slot="button">Foreign</button>
        <div ${attributes}><button id="nested" data-slot="button">Nested</button></div>
      </section>
    </main>
  `;
  await page.setContent(`<style>${stylesheet}</style>${content}`);
  await expect(page.locator("#regular")).toHaveCSS("padding", "14px");
  await expect(page.locator("#utility")).toHaveCSS("padding", "4px");
  await expect(page.locator("#foreign")).toHaveCSS("padding", "37px");
  await expect(page.locator("#nested")).toHaveCSS("padding", "14px");

  await page.addStyleTag({ content: "button { padding: 25px; }" });
  await expect(page.locator("#regular")).toHaveCSS("padding", "25px");
  await expect(page.locator("#utility")).toHaveCSS("padding", "25px");
  await page.addStyleTag({ content: '[data-slot="button"] { padding: 11px; }' });
  await expect(page.locator("#regular")).toHaveCSS("padding", "11px");

  await page.setContent('<div id="host"></div>');
  const shadow = await page.locator("#host").evaluate(
    (host, { stylesheet, content }) => {
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${stylesheet}</style>${content}`;
      return ["regular", "utility", "foreign", "nested"].map(
        (id) => getComputedStyle(root.querySelector(`#${id}`)!).padding,
      );
    },
    { stylesheet, content },
  );
  expect(shadow).toEqual(["14px", "4px", "37px", "14px"]);
});
