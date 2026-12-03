import { expect, test } from "bun:test";
import { css, parts } from "meowcss/meowjsx";
import type { NativeSelect } from "../../../src/components/native-select";
import { partSlot } from "meowjsx/runtime";
import * as meowtail from "../../../src/index";
import { selectorForPart } from "../../../src/theme/selectors";
import { chatFamilyComponents } from "../../../src/theme/families";
import {
  chatStyles,
  defineMeowtailTheme,
  standardOptions,
  standardPreset,
  standardUiTokenValues,
  ui,
  utilityStyles,
  uiTokens,
} from "../../../src/theme/index";

const textValues = Object.values(ui.text);
const theme = defineMeowtailTheme();
const chatTheme = defineMeowtailTheme({ families: [chatStyles] });
const slot = (name: string) => `[data-slot="${name}"]`;

test("the core theme is generated from token definitions and typed part descriptors", () => {
  expect(theme.name).toBe(standardOptions.name);
  expect(theme.defaults.attributes).toEqual({
    "data-meowcss-color-scheme": "auto",
    "data-option-meowtail-density": "comfortable",
  });
  expect(theme.cssText).toContain(`${uiTokens.surface.canvas.name}:`);
  expect(theme.cssText).toContain('data-slot="button"');
  expect(theme.cssText).toContain('data-slot="alert-title"');
  expect(theme.cssText).toContain(".ui-p-group");
  expect(theme.cssText).toContain(".ui-surface-raised");
  expect(theme.cssText.replaceAll("--app-region", "")).not.toContain("--app-");
  expect(theme.cssText).not.toContain("@import");
});

test("serialized part selectors retain adjacent native state conditions", () => {
  const root = selectorForPart(parts<typeof NativeSelect>("native-select").root);
  expect(root).toBe(root.trim());
  expect(theme.cssText).toContain(
    `${root}:not([multiple]):is(:not([size]), [size="0"], [size="1"])`,
  );
});

test("every standard title and reading run uses the UI face; display and reading are theme roles", () => {
  // Another theme (Journal) gives these roles a serif; the standard theme keeps them on the UI face.
  expect(standardUiTokenValues.type.display).toBe(standardUiTokenValues.type.sans);
  expect(standardUiTokenValues.type.reading).toBe(standardUiTokenValues.type.sans);
  expect(standardUiTokenValues.type.readingSize).toBe(standardUiTokenValues.type.body);
  expect(standardUiTokenValues.type.weight.display).toBe(
    standardUiTokenValues.type.weight.semibold,
  );
  expect(standardUiTokenValues.type.quoteStyle).toBe("normal");
  expect(standardUiTokenValues.ink.reading).toEqual(standardUiTokenValues.ink.primary);
  expect(theme.cssText).not.toContain("Iowan Old Style");
  expect(theme.cssText).toContain("--ui-type-display");
  expect(theme.cssText).toContain('data-slot="page-header-title"');
  expect(theme.cssText).toContain('data-slot="section-title"');
});

test("every text utility expands from type ramp tokens alone", () => {
  expect(textValues).toHaveLength(9);
  for (const value of textValues) {
    const declarations = css`
      ${value}
    `.text
      .split(";")
      .map((line) => line.trim())
      .filter((line) => /^(font|letter-spacing|line-height)/.test(line));
    expect(declarations.length).toBeGreaterThan(0);
    for (const declaration of declarations) {
      const literals = declaration.replace(/var\(--[\w-]+\)/g, "").replace(/^[\w-]+:/, "");
      expect(literals.match(/\d/g)).toBeNull();
    }
  }
});

test("the shared utility fragment comes last, after every family rule", () => {
  expect(utilityStyles).toBeDefined();
  expect(chatTheme.cssText.lastIndexOf(".ui-font-mono")).toBeGreaterThan(
    chatTheme.cssText.lastIndexOf('data-slot="assistant-view"'),
  );
});

test("the standard preset is the default and a theme names the families it carries", () => {
  expect(defineMeowtailTheme({ preset: standardPreset }).cssText).toBe(theme.cssText);
  expect(theme.families).toEqual([]);
  expect(chatTheme.families).toEqual(["chat"]);
  expect(chatTheme.name).toBe(theme.name);
});

test("the core theme paints no chat component and chatStyles brings every one", () => {
  // Every slot an exported component declares, by owner; internal Assistant pieces are not exported.
  const owned = new Map<string, string>();
  for (const value of Object.values(meowtail)) {
    const meta = (value as { meta?: { name?: unknown; parts?: readonly string[] } } | null)?.meta;
    if (typeof meta?.name !== "string") continue;
    const component = meta.name;
    for (const part of meta.parts ?? ["root"]) owned.set(partSlot({ component, part }), component);
  }
  const slotsIn = (cssText: string) =>
    new Set(Array.from(cssText.matchAll(/\[data-slot="([\w-]+)"\]/g), ([, name]) => name!));
  // A chat slot is a chat component's own slot, or `name-part` that no core component owns.
  const chatOwner = (name: string) =>
    [...chatFamilyComponents].find(
      (component) =>
        owned.get(name) === component ||
        name === component ||
        (name.startsWith(`${component}-`) && !owned.has(name)),
    );
  const core = [...slotsIn(theme.cssText)].filter((name) => chatOwner(name));
  expect(core).toEqual([]);
  const painted = new Set([...slotsIn(chatTheme.cssText)].map(chatOwner));
  // Internal Assistant rows are painted through their parent's selectors, not their own slot.
  const exported = new Set(owned.values());
  for (const component of chatFamilyComponents)
    if (exported.has(component))
      expect({ component, painted: painted.has(component) }).toEqual({ component, painted: true });
  expect(theme.cssText).not.toContain(slot("prompt-input"));
  expect(chatTheme.cssText).toContain(slot("prompt-input"));
});

test("chat rules follow every core component rule and precede the utilities", () => {
  const css = chatTheme.cssText;
  const firstChat = Math.min(
    ...[...chatFamilyComponents]
      .map((component) => css.indexOf(slot(component)))
      .filter((index) => index >= 0),
  );
  expect(firstChat).toBeGreaterThan(css.lastIndexOf(slot("accordion")));
  expect(css.lastIndexOf(slot("assistant-view"))).toBeLessThan(css.indexOf(".ui-font-mono"));
});

test("host styles come after the component rules and before the utility catalog", () => {
  const host = css`
    .host-rule {
      color: red;
    }
  `;
  const hosted = defineMeowtailTheme({ families: [chatStyles], styles: [host] }).cssText;
  const at = hosted.indexOf(".host-rule");
  expect(at).toBeGreaterThan(hosted.lastIndexOf(slot("assistant-view")));
  expect(at).toBeGreaterThan(hosted.lastIndexOf(slot("button")));
  expect(at).toBeLessThan(hosted.indexOf(".ui-font-mono"));
});

test("shared layout options bind every real instance carrier", () => {
  expect(theme.cssText).toContain('data-slot="stack"');
  expect(theme.cssText).toContain('data-slot="inline"');
  expect(theme.cssText).toContain("data-option-layout-gap");
  expect(theme.cssText).toContain("data-option-grid-gap");
});

test("the complete generated stylesheet, chat family included, parses without dropped or malformed rules", async () => {
  const result = await Bun.build({
    entrypoints: ["standard-theme.css"],
    plugins: [
      {
        name: "theme-source",
        setup(build) {
          build.onResolve({ filter: /^standard-theme\.css$/ }, () => ({
            path: "standard-theme.css",
            namespace: "theme",
          }));
          build.onLoad({ filter: /.*/, namespace: "theme" }, () => ({
            contents: chatTheme.cssText,
            loader: "css",
          }));
        },
      },
    ],
  });
  expect(result.success).toBe(true);
  expect(result.logs).toEqual([]);
});
