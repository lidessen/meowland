import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import {
  doodleTheme,
  doodleUiTokenValues,
  irisTheme,
  irisUiTokenValues,
  ottrTheme,
  ottrUiTokenValues,
  pineTheme,
  pineUiTokenValues,
} from "meowtail/theme";
import {
  journalFonts,
  journalTheme,
  journalUiTokenValues,
  meowTheme,
  meowUiTokenValues,
  standardAuditRules,
  standardTheme,
  standardThemeStyles,
  standardUiTokenValues,
} from "../../../src/theme";

const declaredNames = (cssText: string) =>
  [...new Set(cssText.match(/--ui-[a-z0-9-]+(?=\s*:)/g) ?? [])].sort();

test("journal declares exactly the standard ui roles and paints with the standard rules", () => {
  expect(declaredNames(journalTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  const rules = standardThemeStyles.map((fragment) => fragment.text).join("\n");
  expect(standardTheme.cssText.endsWith(`${rules}\n}`)).toBe(true);
  expect(journalTheme.cssText.endsWith(`${rules}\n}`)).toBe(true);
  expect(journalTheme.name).toBe(standardTheme.name);
  expect(auditCSS(journalTheme.cssText, standardAuditRules)).toEqual([]);
});

test("meow declares exactly the standard ui roles and changes only colors", () => {
  expect(declaredNames(meowTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  const rules = standardThemeStyles.map((fragment) => fragment.text).join("\n");
  expect(meowTheme.cssText.endsWith(`${rules}\n}`)).toBe(true);
  expect(meowTheme.name).toBe(standardTheme.name);
  expect(auditCSS(meowTheme.cssText, standardAuditRules)).toEqual([]);
  for (const group of ["type", "space", "icon", "radius", "shadow", "motion", "layout"] as const)
    expect(meowUiTokenValues[group]).toEqual(standardUiTokenValues[group]);
});

test("the public Ottr theme declares the standard roles and reuses its component rules", () => {
  expect(declaredNames(ottrTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  expect(
    ottrTheme.cssText.endsWith(`${standardThemeStyles.map((style) => style.text).join("\n")}\n}`),
  ).toBe(true);
  expect(ottrTheme.name).toBe(standardTheme.name);
  expect(auditCSS(ottrTheme.cssText, standardAuditRules)).toEqual([]);
});

test("the public Doodle theme uses the same roles and standard component rules", () => {
  expect(declaredNames(doodleTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  expect(
    doodleTheme.cssText.endsWith(`${standardThemeStyles.map((style) => style.text).join("\n")}\n}`),
  ).toBe(true);
  expect(doodleTheme.name).toBe(standardTheme.name);
  expect(auditCSS(doodleTheme.cssText, standardAuditRules)).toEqual([]);
});

test("Iris declares the standard roles, reuses the component rules and opens compact", () => {
  expect(declaredNames(irisTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  expect(
    irisTheme.cssText.endsWith(`${standardThemeStyles.map((style) => style.text).join("\n")}\n}`),
  ).toBe(true);
  expect(irisTheme.name).toBe(standardTheme.name);
  expect(auditCSS(irisTheme.cssText, standardAuditRules)).toEqual([]);
  expect(irisTheme.defaults.attributes["data-option-meowtail-density"]).toBe("compact");
  expect(standardTheme.defaults.attributes["data-option-meowtail-density"]).toBe("comfortable");
});

test("journal lists every web font its type stacks name", () => {
  const { sans, display, reading, mono } = journalUiTokenValues.type;
  // Quoted names that are not system faces must come from the manifest.
  const system =
    /^(Iowan Old Style|Songti SC|Noto Serif CJK SC|Source Han Serif SC|PingFang SC|Hiragino Sans GB|Microsoft YaHei|Segoe UI|SF Mono|JetBrains Mono)$/;
  const named = [sans, display, reading, mono]
    .flatMap((stack) => [...stack.matchAll(/"([^"]+)"/g)].map((match) => match[1]!))
    .filter((family) => !system.test(family));
  const listed = journalFonts.map((font) => font.family);
  expect([...new Set(named)].sort()).toEqual([...listed].sort());
  expect(journalUiTokenValues.type.quoteStyle).toBe("italic");
  expect(journalFonts.find((font) => font.family === "Newsreader Variable")?.styles).toContain(
    "italic",
  );
});

type Pair = readonly [ink: string, surface: string, minimum: number];
const pairs: Pair[] = [
  ...["primary", "reading", "secondary", "tertiary"].flatMap((ink) =>
    ["canvas", "reading", "raised", "fill"].map(
      (surface) => [`ink.${ink}`, `surface.${surface}`, 4.5] as const,
    ),
  ),
  ["ink.chip", "surface.fill", 4.5],
  ["accent.ink", "surface.canvas", 4.5],
  ["accent.ink", "surface.raised", 4.5],
  ["action.onPrimary", "action.primary", 4.5],
  ["action.onDanger", "action.danger", 4.5],
  ["inverse.ink", "inverse.surface", 4.5],
  ...["info", "success", "warning", "danger"].map(
    (status) => [`status.${status}`, "surface.raised", 4.5] as const,
  ),
  ["state.focus", "surface.canvas", 3],
];

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

function read(values: object, path: string, scheme: 0 | 1): string {
  const leaf = path
    .split(".")
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], values);
  return (Array.isArray(leaf) ? leaf[scheme] : leaf) as string;
}

test("all concrete themes keep text, actions and focus readable in both schemes", () => {
  for (const [name, values] of [
    ["standard", standardUiTokenValues],
    ["journal", journalUiTokenValues],
    ["meow", meowUiTokenValues],
    ["ottr", ottrUiTokenValues],
    ["doodle", doodleUiTokenValues],
    ["pine", pineUiTokenValues],
    ["iris", irisUiTokenValues],
  ] as const) {
    for (const scheme of [0, 1] as const) {
      for (const [ink, surface, minimum] of pairs) {
        const ratio = contrast(read(values, ink, scheme), read(values, surface, scheme));
        expect({ name, scheme, ink, surface, pass: ratio >= minimum }).toEqual({
          name,
          scheme,
          ink,
          surface,
          pass: true,
        });
      }
    }
  }
});

test("Ottr can use its accent for compact text on canvas and chrome", () => {
  for (const scheme of [0, 1] as const) {
    const accent = read(ottrUiTokenValues, "accent.base", scheme);
    for (const surface of ["surface.canvas", "surface.raised", "surface.fill"]) {
      expect(contrast(accent, read(ottrUiTokenValues, surface, scheme))).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  }
});

test("Pine's fixed dark terminal preserves readable command, output and state colors", () => {
  const { surface, divider, focus, ...inks } = pineUiTokenValues.terminal;
  expect(pineTheme.name).toBe(standardTheme.name);
  expect(declaredNames(pineTheme.cssText)).toEqual(declaredNames(standardTheme.cssText));
  for (const ink of Object.values(inks)) expect(contrast(ink, surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(focus, surface)).toBeGreaterThanOrEqual(3);
  expect(divider).not.toBe(focus);
});
