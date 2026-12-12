import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import {
  composeUiTokenValues,
  createMeowtailPreset,
  defineMeowtailTheme,
  defineUiTokens,
  irisPreset,
  standardAuditRules,
  standardUiTokenValues,
} from "../../src/theme";

test("axes preserve unrelated roles and sketch changes its own roles", () => {
  const baseline = composeUiTokenValues({ palette: "pine", size: "compact", shadow: "elevated" });
  const rounded = composeUiTokenValues({
    palette: "pine",
    size: "compact",
    shadow: "elevated",
    radius: "none",
  });
  expect(rounded.surface).toEqual(baseline.surface);
  expect(rounded.control).toEqual(baseline.control);
  expect(rounded.shadow).toEqual(baseline.shadow);
  expect(rounded.radius.control).toBe("0px");
  const sketch = composeUiTokenValues({ decoration: "sketch" });
  expect(sketch.line.width).toBe("1.5px");
  expect(sketch.button.pressOffset).toBe("1.5px");
  expect(sketch.radius).toEqual(composeUiTokenValues().radius);
  expect(composeUiTokenValues({ palette: "iris" }).control).toEqual(composeUiTokenValues().control);
  expect(composeUiTokenValues({ size: "relaxed" }).surface).toEqual(composeUiTokenValues().surface);
});

test("composed themes audit and retain preset values", () => {
  const theme = defineMeowtailTheme({
    palette: "pine",
    size: "compact",
    radius: "none",
    shadow: "elevated",
    decoration: "glow",
  });
  expect(auditCSS(theme.cssText, standardAuditRules)).toEqual([]);
  expect(
    defineMeowtailTheme({ preset: irisPreset, radius: "none" }).defaults.attributes[
      "data-option-meowtail-density"
    ],
  ).toBe("compact");
  expect(createMeowtailPreset({ palette: "pine" }).values?.surface).toEqual(
    composeUiTokenValues({ palette: "pine" }).surface,
  );
});

test("theme axes resolve built-in token sets by identity", () => {
  const { ui, defaults } = irisPreset;
  const theme = defineMeowtailTheme({ preset: { ui, defaults }, radius: "none" });
  expect(theme.cssText).toBe(defineMeowtailTheme({ preset: irisPreset, radius: "none" }).cssText);
  const customUi = defineUiTokens(standardUiTokenValues);
  expect(() => defineMeowtailTheme({ preset: { ui: customUi, defaults }, radius: "none" })).toThrow(
    "Composing a custom preset requires its values",
  );
});

test("tablet and touch rules are emitted", () => {
  const css = defineMeowtailTheme().cssText;
  expect(css).toContain("@media (min-width: 641px) and (max-width: 1024px)");
  expect(css).toContain("@media (max-width: 1024px) and (pointer: coarse)");
  expect(css).toContain("--ui-type-line-hero: 40px");
});
