import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail";
import {
  standardOptions,
  standardTheme,
  standardThemeStyles,
  standardThemeTokens,
  uiTokens,
  ui,
  utilityStyles,
} from "meowtail/theme";
import { PresentationText } from "../../src/index";
import {
  presentationOptions,
  presentationTheme,
  presentationThemeStyles,
  presentationThemeTokens,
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

test("complete presentation theme reuses the original catalog, tokens and fragments", () => {
  expect(presentationOptions).toBe(standardOptions);
  expect(presentationThemeTokens).toContain(uiTokens);
  expect(presentationThemeTokens).toContain(presentationTokens);
  for (const group of standardThemeTokens) expect(presentationThemeTokens).toContain(group);
  expect(presentationThemeStyles[0]).toBe(standardThemeStyles[0]);
  expect(presentationThemeStyles.at(-1)).toBe(utilityStyles);
  expect(presentationThemeStyles.filter((fragment) => fragment === utilityStyles)).toHaveLength(1);
  for (const fragment of standardThemeStyles)
    if (fragment !== utilityStyles) expect(presentationThemeStyles).toContain(fragment);
  expect(String(ui.p.panel)).toBe("ui-p-panel");
  expect(presentationTheme.defaults).toEqual(standardTheme.defaults);
  expect(presentationTheme.cssText).toContain('data-slot="button"');
  expect(presentationTheme.cssText).toContain('data-slot="presentation-slide"');
  expect(standardTheme.cssText).not.toContain('data-slot="presentation-slide"');
});
