import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { auditCSS } from "meowcss";
import {
  irisFonts,
  irisTheme,
  irisUiTokenValues,
  standardAuditRules,
  standardTheme,
  standardThemeStyles,
  standardUiTokenValues,
} from "../../../src/theme";

const declaredNames = (cssText: string) =>
  [...new Set(cssText.match(/--ui-[a-z0-9-]+(?=\s*:)/g) ?? [])].sort();

test("Iris declares the standard roles, reuses the component rules and opens compact", () => {
  expect(declaredNames(irisTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  expect(
    irisTheme.cssText.endsWith(`${standardThemeStyles.map((style) => style.text).join("\n")}\n}`),
  ).toBe(true);
  expect(irisTheme.name).toBe(standardTheme.name);
  expect(auditCSS(irisTheme.cssText, standardAuditRules)).toEqual([]);
  expect(irisTheme.defaults.attributes["data-option-meowtail-density"]).toBe("compact");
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

test("the registry carries the Iris values and fonts", () => {
  const file = JSON.parse(
    readFileSync(new URL("../../../registry/themes/iris.json", import.meta.url), "utf8"),
  );
  expect(file).toEqual({
    name: "iris",
    type: "registry:theme",
    fonts: JSON.parse(JSON.stringify(irisFonts)),
    tokens: JSON.parse(JSON.stringify(irisUiTokenValues)),
  });
});
