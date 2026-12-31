import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme, standardOptions, ui, utilityStyles } from "meowtail/theme";
import { PresentationText } from "../../src/index";
import {
  presentationOptions,
  presentationTheme,
  presentationThemeStyles,
  presentationTokens,
} from "../../src/theme";

test("shared UI style adapter binds slides typography in the same runtime", () => {
  const runtime = createRuntime({
    plugins: [createMeowtail()],
  });
  const html = createWebRenderer(runtime).renderToHtml(
    <PresentationText effect="marker">One original text</PresentationText>,
  );
  expect(html).toContain('data-slot="presentation-text"');
  expect(html).toContain('data-option-presentation-text-effect="marker"');
  expect(html).not.toContain(" effect=");
});

test("complete presentation theme adds its own tokens and fragments to the Meowtail core", () => {
  const core = defineMeowtailTheme();
  expect(presentationOptions).toBe(standardOptions);
  expect(presentationThemeStyles).not.toContain(utilityStyles);
  expect(String(ui.p.panel)).toBe("ui-p-panel");
  expect(presentationTheme.defaults).toEqual(core.defaults);
  // The core comes along unchanged: every core rule and token declaration is still emitted.
  expect(presentationTheme.cssText).toContain('data-slot="button"');
  expect(presentationTheme.cssText).toContain(presentationTokens.paper.name);
  expect(presentationTheme.cssText).toContain('data-slot="presentation-slide"');
  expect(core.cssText).not.toContain('data-slot="presentation-slide"');
  // Presentation rules come after the core rules and before the utility catalog.
  const css = presentationTheme.cssText;
  const slide = css.indexOf('data-slot="presentation-slide"');
  expect(slide).toBeGreaterThan(css.indexOf('data-slot="button"'));
  expect(slide).toBeLessThan(css.indexOf(".ui-p-panel"));
  expect(css.lastIndexOf('data-slot="presentation-slide"')).toBeLessThan(
    css.indexOf(".ui-p-panel"),
  );
});
