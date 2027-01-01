import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as themeModule from "../../src/theme/index";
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
const themeNames = ["standard", "journal", "pine", "iris", "meow", "ottr", "doodle"] as const;

const readDist = (path: string) => readFileSync(resolve(distDir, path), "utf8");

test("static CSS subpaths declare cascade layers and generalized boundary-isolated scope", () => {
  const files = [
    "styles.css",
    "content.css",
    "chat.css",
    ...themeNames.map((name) => `themes/${name}.css`),
  ];
  for (const file of files) {
    const css = readDist(file);
    expect(css.startsWith(layerDeclaration)).toBe(true);
    expect(css).toContain(generalizedScope);
    expect(css).not.toContain('data-meowcss-theme="meowtail"');
  }
});

test("styles.css is self-contained with zero undefined token refs and excludes chat/content families", () => {
  const styles = readDist("styles.css");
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

test("all 7 theme CSS subpaths emit pure token layers without component rules", () => {
  for (const name of themeNames) {
    const css = readDist(`themes/${name}.css`);
    expect(css).toContain("@layer meowtail.theme {");
    expect(css).not.toContain("@layer meowtail.components {");
    expect(css).not.toContain("@layer meowtail.base {");
    expect(css).not.toContain("data-slot=");
  }
  expect(readDist("themes/iris.css")).toContain("--ui-control-regular: 32px;");
  expect(readDist("themes/pine.css")).toContain("--ui-surface-canvas: #f7f8f5;");
  expect(readDist("themes/meow.css")).toContain("--ui-accent-base:");
});

test("all 7 JS theme subpaths share preset object identity with meowtail/theme", () => {
  expect(standardPreset).toBe(themeModule.standardPreset);
  expect(journalPreset).toBe(themeModule.journalPreset);
  expect(pinePreset).toBe(themeModule.pinePreset);
  expect(irisPreset).toBe(themeModule.irisPreset);
  expect(meowPreset).toBe(themeModule.meowPreset);
  expect(ottrPreset).toBe(themeModule.ottrPreset);
  expect(doodlePreset).toBe(themeModule.doodlePreset);
});

test("dist/cdn.js is a single self-contained ESM bundle with zero external imports", async () => {
  const cdn = readDist("cdn.js");
  expect([...cdn.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map((m) => m[1])).toEqual([]);
  expect([...cdn.matchAll(/\bimport\s*\(/g)]).toHaveLength(0);
  expect(cdn).toContain("meowjsx.realm");
  expect(cdn).toContain("meowcss.realm");
  const exportBlock = [...cdn.matchAll(/\bexport\s*\{([^}]+)\}/g)].map((m) => m[1]).join(",");
  const exported = new Set(
    exportBlock
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const parts = entry.split(/\s+as\s+/);
        return (parts[1] ?? parts[0]!).trim();
      }),
  );
  for (const name of [
    "tagged",
    "css",
    "cx",
    "defineOptions",
    "defineTokens",
    "defineTheme",
    "themeAttributes",
    "layer",
    "layerOrder",
    "mountStyles",
    "applyTheme",
    "Theme",
  ]) {
    expect(exported.has(name), `missing CDN export: ${name}`).toBe(true);
  }
});
