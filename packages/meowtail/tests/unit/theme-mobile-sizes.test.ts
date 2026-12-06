import { expect, test } from "bun:test";
import {
  defineMeowtailTheme,
  doodleUiTokenValues,
  journalUiTokenValues,
  uiTokens,
} from "../../src/theme";

test("mobile theme rules override the referenced tokens at the theme root", () => {
  const css = defineMeowtailTheme().cssText;
  const selector = ':where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"])';
  const check = (media: string, values: readonly (readonly [string, string])[]) => {
    const start = css.indexOf(`${media} {\n    ${selector} {`);
    expect(start).toBeGreaterThanOrEqual(0);
    const block = css.slice(start, css.indexOf("\n    }", start));
    for (const [reference, value] of values) {
      expect(block).toContain(`${reference.slice(4, -1)}: ${value};`);
    }
  };
  check("@media (max-width: 640px)", [
    [String(uiTokens.space.panel), "16px"],
    [String(uiTokens.space.section), "16px"],
    [String(uiTokens.space.pageInline), "16px"],
    [String(uiTokens.space.pageBlock), "20px"],
    [String(uiTokens.space.insetInline), "14px"],
    [String(uiTokens.space.insetBlock), "10px"],
    [String(uiTokens.type.pageTitle), "22px"],
    [String(uiTokens.type.line.pageTitle), "28px"],
    [String(uiTokens.type.heading), "18px"],
    [String(uiTokens.type.line.heading), "24px"],
    [String(uiTokens.type.hero), "30px"],
    [String(uiTokens.type.line.hero), "36px"],
    [String(uiTokens.type.readingSize), "15px"],
    [String(uiTokens.type.line.reading), "24px"],
    [String(uiTokens.radius.dialog), "16px"],
    [String(uiTokens.radius.panel), "12px"],
  ]);
  check("@media (max-width: 1024px) and (pointer: coarse)", [
    [String(uiTokens.control.small), "32px"],
    [String(uiTokens.control.regular), "38px"],
  ]);
});

test("editorial presets keep their largest type and controls within their intended bounds", () => {
  expect(parseInt(journalUiTokenValues.type.pageTitle)).toBeLessThanOrEqual(36);
  expect(parseInt(journalUiTokenValues.type.hero)).toBeLessThanOrEqual(48);
  expect(parseInt(doodleUiTokenValues.control.regular)).toBeLessThanOrEqual(40);
});
