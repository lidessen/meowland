import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as themeModule from "../../src/theme/index";
import { basePreset } from "../../src/themes/base";
import { standardPreset } from "../../src/themes/standard";
import { journalPreset } from "../../src/themes/journal";
import { pinePreset } from "../../src/themes/pine";
import { irisPreset } from "../../src/themes/iris";
import { meowPreset } from "../../src/themes/meow";
import { ottrPreset } from "../../src/themes/ottr";
import { doodlePreset } from "../../src/themes/doodle";

const distDir = resolve(import.meta.dir, "../../dist");
const layerDeclaration =
  "@layer meowtail.base, meowtail.components, meowtail.theme, meowtail.utilities;";
const generalizedScope =
  "@scope (:where(:root, [data-meowcss-theme])) to (:where([data-meowcss-boundary]))";
const themeNames = [
  "base",
  "standard",
  "journal",
  "pine",
  "iris",
  "meow",
  "ottr",
  "doodle",
] as const;

const readDist = (path: string) => readFileSync(resolve(distDir, path), "utf8");

test("static CSS subpaths declare cascade layers and generalized boundary-isolated scope", () => {
  const files = ["content.css", "chat.css", ...themeNames.map((name) => `themes/${name}.css`)];
  for (const file of files) {
    const css = readDist(file);
    expect(css.startsWith(layerDeclaration)).toBe(true);
    expect(css).toContain(generalizedScope);
    expect(css).not.toContain('data-meowcss-theme="meowtail"');
  }
});

for (const name of themeNames) {
  test(`${name} resolves all core tokens and excludes chat and content families`, () => {
    const styles = readDist(`themes/${name}.css`);
    for (const layer of ["base", "components", "theme", "utilities"]) {
      expect(styles).toContain(`@layer meowtail.${layer} {\n${generalizedScope}`);
    }
    expect(styles).toContain(".ui-bg-fill");
    const defined = new Set([...styles.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]!));
    const refs = new Set(
      [...styles.matchAll(/var\(\s*(--(?:ui|alert|code-highlight)-[a-zA-Z0-9-]+)(?=[,\s)])/g)].map(
        (m) => m[1]!,
      ),
    );
    const missing = [...refs].filter((name) => !defined.has(name));
    expect(missing).toEqual([]);
    expect(styles).toContain('data-slot="button"');
    expect(styles).toContain('data-slot="card"');
    expect(styles).toContain('data-slot="alert"');
    for (const slot of [
      "prompt-input",
      "message-list",
      "assistant-view",
      "code-block",
      "mermaid-diagram",
      "chart",
      "json-tree",
      "sources",
      "search-results",
    ]) {
      expect(new RegExp(`data-slot="${slot}(?:-|\\")`).test(styles)).toBe(false);
    }
  });
}

test("content.css and chat.css deliver incremental component rules in @layer meowtail.components", () => {
  const content = readDist("content.css");
  expect(content).toContain("@layer meowtail.components");
  for (const slot of [
    "code-block",
    "chart",
    "terminal",
    "mermaid-diagram",
    "markdown",
    "json-tree",
    "sources",
    "search-results",
  ]) {
    expect(content).toContain(`data-slot="${slot}"`);
  }

  const chat = readDist("chat.css");
  expect(chat).toContain("@layer meowtail.components");
  for (const slot of ["prompt-input", "message", "assistant-view"]) {
    expect(chat).toContain(`data-slot="${slot}"`);
  }
});

test("theme files include the selected preset defaults", () => {
  expect(readDist("themes/base.css")).toContain("--ui-accent-base: #0a0a0a;");
  expect(readDist("themes/standard.css")).toContain("--ui-accent-base: #2563eb;");
  expect(readDist("themes/iris.css")).toContain("--ui-control-regular: 32px;");
  expect(readDist("themes/pine.css")).toContain("--ui-surface-canvas: #f7f8f5;");
  expect(readDist("themes/meow.css")).toContain("--ui-accent-base:");
});

test("all JS theme subpaths share preset object identity with meowtail/theme", () => {
  expect(basePreset).toBe(themeModule.basePreset);
  expect(standardPreset).toBe(themeModule.standardPreset);
  expect(journalPreset).toBe(themeModule.journalPreset);
  expect(pinePreset).toBe(themeModule.pinePreset);
  expect(irisPreset).toBe(themeModule.irisPreset);
  expect(meowPreset).toBe(themeModule.meowPreset);
  expect(ottrPreset).toBe(themeModule.ottrPreset);
  expect(doodlePreset).toBe(themeModule.doodlePreset);
});

test("the base palette is monochrome in both JS and static themes", () => {
  for (const cssText of [
    themeModule.defineMeowtailTheme({ preset: basePreset }).cssText,
    readDist("themes/base.css"),
  ]) {
    expect(cssText).toContain("--ui-accent-base: #0a0a0a;");
    expect(cssText).toContain("--ui-shadow-field: none;");
    expect(cssText).toContain("--ui-shadow-thumb: none;");
    expect(cssText).toContain("--ui-radius-lg: 2px;");
    for (const match of cssText.matchAll(
      /#([\da-f]{2})([\da-f]{2})([\da-f]{2})\b|rgb\((\d+) (\d+) (\d+)/gi,
    )) {
      const [red, green, blue] = match.slice(match[1] ? 1 : 4);
      expect(red).toBe(green);
      expect(red).toBe(blue);
    }
  }
});
