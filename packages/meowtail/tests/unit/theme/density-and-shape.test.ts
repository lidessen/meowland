import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { auditCSS } from "meowcss";
import { css } from "meowcss/meowjsx";
import {
  defineUiTokens,
  doodleUiTokenValues,
  irisUiTokenValues,
  journalUiTokenValues,
  meowUiTokenValues,
  ottrTheme,
  ottrUiTokenValues,
  pineUiTokenValues,
  standardAuditRules,
  standardCompactDensity,
  standardOptions,
  standardTheme,
  standardThemeStyles,
  standardUiTokenValues,
  ui,
  uiTokens,
} from "../../../src/theme";

const themes = {
  standard: standardUiTokenValues,
  journal: journalUiTokenValues,
  meow: meowUiTokenValues,
  ottr: ottrUiTokenValues,
  doodle: doodleUiTokenValues,
  pine: pineUiTokenValues,
  iris: irisUiTokenValues,
} as const;

const rule = (cssText: string, selector: string) => {
  const start = cssText.indexOf(selector);
  expect(start).toBeGreaterThan(-1);
  return cssText.slice(start, cssText.indexOf("}", start));
};

test("density is a theme option that resolves the console scale to token values", () => {
  expect(standardOptions.axes.density).toEqual(["comfortable", "compact"]);
  const comfortable = rule(
    standardTheme.cssText,
    ':where([data-meowcss-scope], :scope[data-meowcss-scope]):where([data-option-meowtail-density="comfortable"])',
  );
  const compact = rule(
    standardTheme.cssText,
    ':where([data-meowcss-scope], :scope[data-meowcss-scope]):where([data-option-meowtail-density="compact"])',
  );
  expect(comfortable).toContain("--ui-type-body: 14px;");
  expect(comfortable).toContain("--ui-control-regular: 36px;");
  expect(compact).toContain("--ui-type-body: 13px;");
  expect(compact).toContain("--ui-type-line-body: 20px;");
  expect(compact).toContain("--ui-type-leading: 1.5384615385;");
  expect(compact).toContain("--ui-control-regular: 32px;");
  expect(compact).toContain("--ui-space-panel: 16px;");
  expect(compact).toContain("--ui-space-section: 16px;");
  expect(standardCompactDensity.type.body).toBe("13px");
});

test("a theme's own value is its comfortable branch and a host selects density per region", () => {
  const comfortable = rule(
    ottrTheme.cssText,
    ':where([data-meowcss-scope], :scope[data-meowcss-scope]):where([data-option-meowtail-density="comfortable"])',
  );
  expect(comfortable).toContain(`--ui-space-panel: ${ottrUiTokenValues.space.panel};`);
  expect(standardOptions.select({ density: "compact" }).attributes).toEqual({
    "data-option-meowtail-density": "compact",
  });
});

test("density needs a single value to move; a color pair cannot be a density role", () => {
  expect(() => defineUiTokens(standardUiTokenValues, { surface: { canvas: "#000000" } })).toThrow(
    "Density needs a single value at ui.surface.canvas",
  );
});

test("every theme names each shape role and the default roles follow the ladder", () => {
  const roles = ["control", "controlSmall", "field", "row", "card", "panel", "overlay", "dialog"];
  for (const [name, values] of Object.entries(themes)) {
    for (const role of roles) expect(role in values.radius, `${name}.${role}`).toBe(true);
  }
  const ladder = (value: string) => /^var\(--ui-radius-(xs|sm|md|lg|xl|xxl|full)\)$/.test(value);
  for (const name of ["standard", "journal", "meow", "ottr", "doodle", "pine"] as const) {
    for (const role of roles)
      expect(
        ladder((themes[name].radius as Record<string, string>)[role]!),
        `${name}.${role}`,
      ).toBe(true);
  }
  expect(standardUiTokenValues.radius.control).toBe("var(--ui-radius-lg)");
  expect(standardUiTokenValues.radius.controlSmall).toBe("var(--ui-radius-md)");
  expect(standardUiTokenValues.radius.card).toBe("var(--ui-radius-xl)");
  expect(standardUiTokenValues.radius.dialog).toBe("var(--ui-radius-xxl)");
});

test("components paint with the shape roles where one fits", () => {
  const text = standardThemeStyles.map((style) => style.text).join("\n");
  const blocks = [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
    (match) => [match[1]!, match[2]!] as const,
  );
  const painted = (role: keyof typeof uiTokens.radius, part: string) =>
    expect(
      blocks.some(
        ([selector, body]) =>
          selector.includes(`"${part}"`) &&
          body.includes(`border-radius: ${String(uiTokens.radius[role])};`),
      ),
      `${part} paints radius.${role}`,
    ).toBe(true);
  painted("card", "list-group");
  painted("card", "resource-card");
  painted("row", "item");
  painted("overlay", "popover-content");
  painted("dialog", "dialog-content");
  painted("controlSmall", "tabs-tab");
  painted("field", "select-search");
  expect(text).toContain(`border-radius: ${String(uiTokens.radius.control)}`);
  expect(text).toContain(`border-radius: ${String(uiTokens.radius.field)}`);
});

test("a growing field is not a capsule: Textarea, list NativeSelect and TokenInput take the row shape", () => {
  const text = standardThemeStyles.map((style) => style.text).join("\n");
  const at = text.indexOf('[data-slot="textarea"]', text.indexOf("A box that grows"));
  expect(at).toBeGreaterThan(-1);
  expect(text).toContain(`border-radius: ${String(uiTokens.radius.row)}`);
});

test("the glass surface is translucent over a blur with a solid fallback", () => {
  const glass = String(ui.surface.glass);
  expect(glass).toBe("ui-surface-glass");
  const body = css`
    ${ui.surface.glass}
  `.text;
  expect(body).toContain(`background: ${uiTokens.surface.overlay};`);
  expect(body).toContain("@supports (backdrop-filter: blur(1px))");
  expect(body).toMatch(
    /@media \(prefers-reduced-transparency: reduce\)\s*\{[^}]*backdrop-filter: none;/,
  );
  expect(body).toContain(`backdrop-filter: ${uiTokens.effect.backdrop};`);
  expect(body).toContain(`background: ${uiTokens.surface.glass};`);
  expect(auditCSS(standardTheme.cssText, standardAuditRules)).toEqual([]);
});

test("PageFrame inset raises the body as a panel inset from the canvas", () => {
  const text = standardThemeStyles.map((style) => style.text).join("\n");
  expect(text).toContain('[data-option-page-frame-variant="inset"]');
  expect(text).toContain(`border-radius: ${String(uiTokens.radius.panel)}`);
});

function channels(value: string): [number, number, number, number] {
  const hex = /^#(\w{2})(\w{2})(\w{2})$/.exec(value);
  if (hex) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16), 1];
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+)%)?\)$/.exec(value);
  if (!rgb) throw new Error(`Unreadable color ${value}`);
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] ? Number(rgb[4]) / 100 : 1];
}
function luminance([r, g, b]: number[]): number {
  const [lr, lg, lb] = [r!, g!, b!].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
}
function over(fill: string, ground: string): number[] {
  const [fr, fg, fb, alpha] = channels(fill);
  const [gr, gg, gb] = channels(ground);
  return [
    fr * alpha + gr * (1 - alpha),
    fg * alpha + gg * (1 - alpha),
    fb * alpha + gb * (1 - alpha),
  ];
}

test("each status ink reads on its soft tint over the raised surface in every theme", () => {
  const failures: string[] = [];
  for (const [name, values] of Object.entries(themes)) {
    for (const scheme of [0, 1] as const) {
      for (const tone of ["info", "success", "warning", "danger"] as const) {
        const ink = (values.status[tone] as readonly string[])[scheme]!;
        const soft = (values.status[`${tone}Soft` as "infoSoft"] as readonly string[])[scheme]!;
        const ground = (values.surface.raised as readonly string[])[scheme]!;
        const tint = over(soft, ground);
        const [light, dark] = [luminance(channels(ink)), luminance(tint)].sort((a, b) => b - a);
        const ratio = (light! + 0.05) / (dark! + 0.05);
        if (ratio < 4.5) failures.push(`${name} ${tone} ${scheme}: ${ratio.toFixed(2)}`);
      }
    }
  }
  expect(failures).toEqual([]);
});

test("registry theme presets carry the same values as the theme files", () => {
  const registered = { ottr: ottrUiTokenValues, pine: pineUiTokenValues };
  const fonts = {
    ottr: [],
    pine: [{ family: "Inter Variable", package: "@fontsource-variable/inter", styles: ["normal"] }],
  };
  for (const [name, values] of Object.entries(registered)) {
    const file = JSON.parse(
      readFileSync(new URL(`../../../registry/themes/${name}.json`, import.meta.url), "utf8"),
    );
    expect(file).toEqual({
      name,
      type: "registry:theme",
      fonts: fonts[name as keyof typeof fonts],
      tokens: JSON.parse(JSON.stringify(values)),
    });
  }
});
