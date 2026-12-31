import { expect, test } from "@playwright/test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { Button, Input, Stack } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { standardOptions, defineMeowtailTheme } from "meowtail/theme";

const theme = defineMeowtailTheme();
const rootAttributes = themeAttributes(theme, standardOptions.select({ scheme: "light" }));
const attributes = Object.entries(rootAttributes)
  .map(([name, value]) => `${name}="${value}"`)
  .join(" ");

function content() {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  return createWebRenderer(runtime).renderToHtml(
    <Stack>
      <p id="plain">Plain explanatory text beside shared controls.</p>
      <Button id="control">Save</Button>
      <Input aria-label="Project name" />
      <div style="font-size:28px;line-height:1.3" id="author">
        <div {...themeAttributes(undefined, standardOptions.select({ scheme: "dark" }))}>
          <p id="configuration">A local appearance keeps its author's typography.</p>
          <div {...themeAttributes(undefined, standardOptions.select({ scheme: "light" }))}>
            <p id="restored">A light region resolves its own text color again.</p>
          </div>
        </div>
        <div {...rootAttributes}>
          <p id="nested">An explicit nested theme keeps its author's typography.</p>
        </div>
        <div data-meowcss-theme="foreign" data-meowcss-scope="">
          <p id="foreign">Another theme owns its text color.</p>
        </div>
      </div>
    </Stack>,
  );
}

for (const placement of ["document", "embedded"]) {
  test(`the ${placement} entry theme supplies ordinary text typography without preview CSS`, async ({
    page,
  }) => {
    const markup = content();
    await page.setContent(`<!doctype html><html ${placement === "document" ? attributes : ""}>
      <head><style>:where([data-meowcss-theme="foreign"]) {color:rgb(90,30,50)}
      ${theme.cssText}</style></head>
      <body style="margin:0">${placement === "document" ? markup : `<p id="outside" style="font:22px serif">Host text</p><main ${attributes}>${markup}</main>`}</body>
      </html>`);
    const typography = await page.locator("#control").evaluate((element) => {
      const style = getComputedStyle(element);
      return { family: style.fontFamily, size: style.fontSize, leading: style.lineHeight };
    });
    await expect(page.locator("#plain")).toHaveCSS("font-family", typography.family);
    await expect(page.locator("#plain")).toHaveCSS("font-size", typography.size);
    await expect(page.locator("#plain")).toHaveCSS("line-height", typography.leading);
    await expect(page.getByRole("textbox")).toHaveCSS("font-family", typography.family);
    await expect(page.locator("#configuration")).toHaveCSS("font-size", "28px");
    await expect(page.locator("#nested")).toHaveCSS("font-size", "28px");
    const lineHeight = await page
      .locator("#nested")
      .evaluate((element) => Number.parseFloat(getComputedStyle(element).lineHeight));
    expect(lineHeight).toBeCloseTo(36.4, 2);
    const ink = await page.locator("#plain").evaluate((element) => getComputedStyle(element).color);
    await expect(page.locator("#configuration")).not.toHaveCSS("color", ink);
    await expect(page.locator("#restored")).toHaveCSS("color", ink);
    await expect(page.locator("#nested")).toHaveCSS("color", ink);
    await expect(page.locator("#foreign")).toHaveCSS("color", "rgb(90, 30, 50)");
    if (placement === "embedded")
      await expect(page.locator("#outside")).toHaveCSS("font-size", "22px");
  });
}

test("the preflight resets elements and any host rule still overrides it", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${theme.cssText}
    .host {font:20px/1.8 serif;color:rgb(80,40,20)}
    .spaced {margin-top:12px}
    </style><main ${attributes} class="host"><p id="copy">Author typography</p>
    <h2 id="heading">Plain heading</h2><ul id="list"><li>Item</li></ul>
    <p id="spaced" class="spaced">Spaced</p><div id="edge" style="border-width:1px"></div></main>`);
  await expect(page.locator("#copy")).toHaveCSS("font-size", "20px");
  await expect(page.locator("#copy")).toHaveCSS("line-height", "36px");
  await expect(page.locator("#copy")).toHaveCSS("color", "rgb(80, 40, 20)");
  await expect(page.locator("#copy")).toHaveCSS("margin-top", "0px");
  await expect(page.locator("#heading")).toHaveCSS("font-size", "20px");
  await expect(page.locator("#list")).toHaveCSS("list-style-type", "none");
  await expect(page.locator("#list")).toHaveCSS("padding-left", "0px");
  await expect(page.locator("#spaced")).toHaveCSS("margin-top", "12px");
  await expect(page.locator("#edge")).toHaveCSS("border-top-style", "solid");
  // The reset keeps the browser's centering of a modal dialog.
  await page.evaluate(() => {
    const dialog = document.createElement("dialog");
    dialog.id = "dialog";
    dialog.style.width = "200px";
    dialog.textContent = "Centered";
    document.querySelector("main")!.append(dialog);
    dialog.showModal();
  });
  const box = (await page.locator("#dialog").boundingBox())!;
  const width = page.viewportSize()!.width;
  expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
});
