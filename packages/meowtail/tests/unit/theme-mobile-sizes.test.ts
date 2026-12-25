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
    const marker = `${media} {\n    ${selector} {`;
    const blocks: string[] = [];
    let from = 0;
    while (true) {
      const start = css.indexOf(marker, from);
      if (start < 0) break;
      const end = css.indexOf("\n    }", start);
      blocks.push(css.slice(start, end));
      from = end;
    }
    expect(blocks.length).toBeGreaterThan(0);
    const combined = blocks.join("\n");
    for (const [reference, value] of values) {
      expect(combined).toContain(`${reference.slice(4, -1)}: ${value};`);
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
