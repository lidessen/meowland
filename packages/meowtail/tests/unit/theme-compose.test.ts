import { expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { auditCSS } from "meowcss";
import {
  composeUiTokenValues,
  createMeowtailPreset,
  defineMeowtailTheme,
  defineUiTokens,
  irisPreset,
  ottrPreset,
  journalPreset,
  doodlePreset,
  pinePreset,
  meowPreset,
  standardPreset,
  standardAuditRules,
  themePalettes,
  chatStyles,
  standardUiTokenValues,
  ottrUiTokenValues,
  journalUiTokenValues,
  doodleUiTokenValues,
  pineUiTokenValues,
  meowUiTokenValues,
  irisUiTokenValues,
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

test("all built-in palettes compose synchronously with every preset base", () => {
  const presets = {
    neutral: [standardPreset, standardUiTokenValues],
    iris: [irisPreset, irisUiTokenValues],
    meow: [meowPreset, meowUiTokenValues],
    pine: [pinePreset, pineUiTokenValues],
    doodle: [doodlePreset, doodleUiTokenValues],
    journal: [journalPreset, journalUiTokenValues],
    ottr: [ottrPreset, ottrUiTokenValues],
  } as const;
  const names = Object.keys(presets) as (keyof typeof presets)[];
  expect(new Set(names.map((name) => presets[name][1])).size).toBe(names.length);
  for (const name of names) {
    const [, source] = presets[name];
    const { surface, ink, state, action, accent, status, terminal, inverse, marker, glyph, line } =
      source;
    const { width: _width, raisedWidth: _raisedWidth, ...lineColors } = line;
    const projected = {
      surface,
      ink,
      state,
      action,
      accent,
      status,
      terminal,
      inverse,
      marker,
      glyph: { selectChevron: glyph.selectChevron },
      line: lineColors,
    };
    expect(themePalettes[name]).toEqual(projected);
    for (const baseName of names) {
      const [preset, base] = presets[baseName];
      expect(Object.isFrozen(base)).toBe(false);
      const expected = {
        ...base,
        ...projected,
        line: { ...base.line, ...lineColors },
        glyph: { ...base.glyph, ...projected.glyph },
      };
      const recipe = { base, palette: name, density: preset.defaults.density };
      expect(composeUiTokenValues(recipe)).toEqual(expected);
      const composed = createMeowtailPreset(recipe);
      expect(composed.values).toEqual(expected);
      expect(composed.values).not.toBe(base);
      expect(defineMeowtailTheme({ preset, palette: name, families: [chatStyles] }).cssText).toBe(
        defineMeowtailTheme({ preset: composed, families: [chatStyles] }).cssText,
      );
    }
  }
});

test("opt-in preset consumers tree-shake unused built-in palettes", async () => {
  const repoRoot = resolve(import.meta.dir, "../../../..");
  const dir = await mkdtemp(join(tmpdir(), "meowtail-palette-shake-"));
  try {
    const entry = join(dir, "iris-opt-in.ts");
    await writeFile(
      entry,
      [
        `import { assembleMeowtailTheme, buttonStyleGroup, irisPreset } from ${JSON.stringify(Bun.resolveSync("meowtail/theme", repoRoot))};`,
        "export const theme = assembleMeowtailTheme({ preset: irisPreset, groups: [buttonStyleGroup] });",
      ].join("\n"),
    );
    const result = await Bun.build({
      entrypoints: [entry],
      target: "browser",
      format: "esm",
      minify: true,
    });
    expect(result.success).toBe(true);
    const text = await result.outputs[0]!.text();
    expect(text).toContain("#5b5bd6");
    // Colors unique to other built-in palettes must be dropped when only irisPreset is imported.
    expect(text).not.toContain("#e71c22");
    expect(text).not.toContain("#206347");
    expect(text).not.toContain("#8a1c1c");
    expect(text).not.toContain("#f6db87");
    expect(text).not.toContain("#2c7765");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
