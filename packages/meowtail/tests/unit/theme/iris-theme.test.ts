import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import {
  defineMeowtailTheme,
  irisFonts,
  irisPreset,
  irisUiTokenValues,
  standardAuditRules,
  standardFoundationStyles,
  standardUiTokenValues,
} from "../../../src/theme";

const declaredNames = (cssText: string) =>
  [...new Set(cssText.match(/--ui-[a-z0-9-]+(?=\s*:)/g) ?? [])].sort();

test("Iris declares the standard roles, reuses the component rules and opens compact", () => {
  const standard = defineMeowtailTheme();
  const iris = defineMeowtailTheme({ preset: irisPreset });
  const rules = standard.cssText.slice(standard.cssText.indexOf(standardFoundationStyles.text));
  expect(declaredNames(iris.cssText)).toEqual(declaredNames(standard.cssText));
  expect(iris.cssText.endsWith(rules)).toBe(true);
  expect(iris.name).toBe(standard.name);
  expect(auditCSS(iris.cssText, standardAuditRules)).toEqual([]);
  expect(iris.defaults.attributes["data-option-meowtail-density"]).toBe("compact");
});

test("Iris makes controls and fields capsules without touching cards or the ladder", () => {
  const { radius } = irisUiTokenValues;
  expect([radius.control, radius.controlSmall, radius.field]).toEqual(["999px", "999px", "999px"]);
  expect(radius.card).toBe("var(--ui-radius-xl)");
  expect(radius.md).toBe(standardUiTokenValues.radius.md);
});

test("Iris lists every web font its stacks name", () => {
  const { sans, display, reading, mono } = irisUiTokenValues.type;
  const named = [sans, display, reading, mono]
    .flatMap((stack) => [...stack.matchAll(/"([^"]+)"/g)].map((match) => match[1]!))
    .filter((family) => family.endsWith("Variable"));
  expect([...new Set(named)].sort()).toEqual(irisFonts.map((font) => font.family).sort());
});
