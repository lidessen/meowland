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

function extractLayerBlock(css: string, layer: string): string {
  const header = `@layer meowtail.${layer} {`;
  const start = css.indexOf(header);
  if (start === -1) throw new Error(`Missing layer ${layer}`);
  let depth = 0;
  for (let i = start + header.length - 1; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(start + header.length, i);
    }
  }
  throw new Error(`Unclosed layer ${layer}`);
}

const optionalSlots = [
  "prompt-input",
  "message-list",
  "assistant-view",
  "code-block",
  "mermaid-diagram",
  "chart",
  "json-tree",
  "sources",
  "search-results",
] as const;

const baseThemeHooks = [
  "prompt-input-suggestions",
  "mermaid-diagram-canvas",
  "sources",
  "sources-link",
] as const;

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

    // Optional-family rules must never enter base, components, or utilities for any theme.
    for (const layer of ["base", "components", "utilities"] as const) {
      const layerBody = extractLayerBlock(styles, layer);
      for (const slot of optionalSlots) {
        expect(
          new RegExp(`data-slot="${slot}(?:-|\\")`).test(layerBody),
          `${name} @layer meowtail.${layer} unexpectedly includes ${slot}`,
        ).toBe(false);
      }
    }

    // In the theme layer, only base's explicit decoration hooks may reference optional-family parts.
    const themeBody = extractLayerBlock(styles, "theme");
    if (name === "base") {
      for (const hook of baseThemeHooks) {
        expect(themeBody, `base theme layer missing hook ${hook}`).toContain(
          `[data-slot="${hook}"]`,
        );
      }
      const themeWithoutHooks = themeBody.replace(
        new RegExp(`\\[data-slot="(?:${baseThemeHooks.join("|")})"`, "g"),
        "",
      );
      for (const slot of optionalSlots) {
        expect(
          new RegExp(`data-slot="${slot}(?:-|\\")`).test(themeWithoutHooks),
          `base @layer meowtail.theme unexpectedly includes ${slot}`,
        ).toBe(false);
      }
    } else {
      for (const slot of optionalSlots) {
        expect(
          new RegExp(`data-slot="${slot}(?:-|\\")`).test(themeBody),
          `${name} @layer meowtail.theme unexpectedly includes ${slot}`,
        ).toBe(false);
      }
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
  const baseCss = readDist("themes/base.css");
  expect(baseCss).toContain("--ui-accent-base: #0a0a0a;");
  expect(baseCss).toContain("--ui-control-regular: 32px;");
  expect(baseCss).toContain("--ui-type-body: 13px;");
  expect(basePreset.defaults).toEqual({ scheme: "auto", density: "compact" });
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

test("the base palette is crisp monochrome with restrained danger red in both JS and static themes", () => {
  const dangerColors = new Set(["#c81e1e", "#f87171", "200,30,30", "248,113,113"]);
  const dangerDeclarations = new Set([
    "--ui-action-danger",
    "--ui-status-danger",
    "--ui-status-danger-soft",
  ]);
  for (const cssText of [
    themeModule.defineMeowtailTheme({ preset: basePreset }).cssText,
    readDist("themes/base.css"),
  ]) {
    expect(cssText).toContain("--ui-surface-canvas: #ffffff;");
    expect(cssText).toContain("--ui-surface-canvas: #141414;");
    expect(cssText).toContain("--ui-surface-fill: #f5f5f5;");
    expect(cssText).toContain("--ui-surface-fill: #262626;");
    expect(cssText).toContain("--ui-line-edge: #e5e5e5;");
    expect(cssText).toContain("--ui-line-edge: #2e2e2e;");
    expect(cssText).toContain("--ui-line-divider: #e5e5e5;");
    expect(cssText).toContain("--ui-line-divider: #2e2e2e;");
    expect(cssText).toContain("--ui-line-control: #8e8e8e;");
    expect(cssText).toContain("--ui-line-control: #6e6e6e;");
    expect(cssText).toContain("--ui-line-control-hover: #000000;");
    expect(cssText).toContain("--ui-line-control-hover: #ffffff;");
    expect(cssText).toContain("--ui-state-focus: #000000;");
    expect(cssText).toContain("--ui-state-focus: #ffffff;");
    expect(cssText).toContain("--ui-accent-base: #0a0a0a;");
    expect(cssText).toContain("--ui-action-danger: #c81e1e;");
    expect(cssText).toContain("--ui-action-danger: #f87171;");
    expect(cssText).toContain("--ui-status-danger: #c81e1e;");
    expect(cssText).toContain("--ui-status-danger: #f87171;");
    expect(cssText).toContain("--ui-status-danger-soft: rgb(200 30 30 / 6%);");
    expect(cssText).toContain("--ui-status-danger-soft: rgb(248 113 113 / 12%);");
    expect(cssText).toContain("--ui-accent-selected: #dddddd;");
    expect(cssText).toContain("--ui-accent-selected: #303030;");
    expect(cssText).toContain("--ui-shadow-thumb: inset 0 0 0 1px #8e8e8e;");
    expect(cssText).toContain("--ui-shadow-thumb: inset 0 0 0 1px #6e6e6e;");
    for (const step of ["xs", "sm", "md", "lg", "xl", "xxl", "full"]) {
      expect(cssText).toContain(`--ui-radius-${step}: 0px;`);
    }
    expect(cssText).toMatch(/--ui-radius-dialog:\s*0px;/);
    expect(cssText).toMatch(/--ui-radius-panel:\s*0px;/);
    expect(cssText).toMatch(/--chat-bubble-radius:\s*0px;/);
    expect(cssText).toMatch(/--chat-composer-radius:\s*0px[;}]/);
    for (const role of ["raised", "field", "action", "filled", "pressed", "knob", "dock"]) {
      expect(cssText).toContain(`--ui-shadow-${role}: none;`);
    }
    expect(cssText).toContain(
      "--ui-shadow-float: 0 1px 2px rgb(0 0 0 / 6%), 0 8px 24px -8px rgb(0 0 0 / 16%);",
    );
    expect(cssText).toContain(
      "--ui-shadow-sheet: 0 1px 2px rgb(0 0 0 / 6%), 0 8px 24px -8px rgb(0 0 0 / 16%);",
    );
    expect(cssText).toContain(
      "--ui-shadow-float: 0 1px 2px rgb(0 0 0 / 40%), 0 8px 24px -8px rgb(0 0 0 / 64%);",
    );
    expect(cssText).toContain(
      "--ui-shadow-sheet: 0 1px 2px rgb(0 0 0 / 40%), 0 8px 24px -8px rgb(0 0 0 / 64%);",
    );
    for (const match of cssText.matchAll(
      /#([\da-f]{2})([\da-f]{2})([\da-f]{2})\b|rgb\((\d+) (\d+) (\d+)/gi,
    )) {
      const [red, green, blue] = match.slice(match[1] ? 1 : 4);
      if (red === green && red === blue) continue;
      const key = match[1] ? `#${red}${green}${blue}`.toLowerCase() : `${red},${green},${blue}`;
      const start = Math.max(
        cssText.lastIndexOf("{", match.index),
        cssText.lastIndexOf("}", match.index),
        cssText.lastIndexOf(";", match.index),
      );
      const prop = cssText.slice(start + 1, match.index).match(/^\s*(--?[a-zA-Z0-9-]+)\s*:/)?.[1];
      expect(
        prop !== undefined && dangerDeclarations.has(prop),
        `unexpected chromatic color ${match[0]} in declaration ${prop ?? "<unknown>"}`,
      ).toBe(true);
      expect(dangerColors.has(key), `unexpected chromatic color ${match[0]} in ${prop}`).toBe(true);
    }
  }
});
