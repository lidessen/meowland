import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import {
  WindowTitleBar,
  WindowTitleBarLeading,
  WindowTitleBarTitle,
  WindowTitleBarTrailing,
} from "../../../src/components/window-title-bar";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";

const theme = defineMeowtailTheme();
defaultRuntime.use(createMeowtail());

test("the title bar is a header with leading, title and trailing slots", () => {
  const html = renderToHtml(
    <WindowTitleBar>
      <WindowTitleBarLeading>
        <button type="button">Back</button>
      </WindowTitleBarLeading>
      <WindowTitleBarTitle>Meowland</WindowTitleBarTitle>
      <WindowTitleBarTrailing>
        <button type="button">Search</button>
      </WindowTitleBarTrailing>
    </WindowTitleBar>,
  );
  expect(html).toContain("<header");
  expect(html).toContain('data-slot="window-title-bar"');
  for (const part of ["leading", "title", "trailing"])
    expect(html).toContain(`data-slot="window-title-bar-${part}"`);
  expect(html).toContain("Meowland");
  expect(html.indexOf("Back")).toBeLessThan(html.indexOf("Meowland"));
  expect(html.indexOf("Meowland")).toBeLessThan(html.indexOf("Search"));
});

test("the theme makes the bar a drag area that keeps clear of the shell's room", () => {
  const css = theme.cssText;
  const root = 'data-slot="window-title-bar"';
  expect(css).toContain(root);
  expect(css).toContain("--app-region: drag");
  expect(css).toContain("--app-region: no-drag");
  expect(css).toContain("var(--mygo-titlebar-height,");
  expect(css).toContain("var(--mygo-titlebar-inset-left,");
  expect(css).toContain("var(--mygo-titlebar-inset-right,");
});
