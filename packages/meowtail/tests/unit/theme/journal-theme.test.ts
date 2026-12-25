import { expect, test } from "bun:test";
import { auditCSS } from "meowcss";
import {
  chatStyles,
  defineMeowtailTheme,
  doodlePreset,
  irisPreset,
  irisUiTokenValues,
  journalFonts,
  journalPreset,
  journalUiTokenValues,
  meowPreset,
  meowUiTokenValues,
  ottrPreset,
  ottrUiTokenValues,
  pinePreset,
  pineUiTokenValues,
  standardAuditRules,
  standardFoundationStyles,
  standardPreset,
  standardUiTokenValues,
  doodleUiTokenValues,
  type MeowtailPreset,
} from "../../../src/theme";

const declaredNames = (cssText: string) =>
  [...new Set(cssText.match(/--ui-[a-z0-9-]+(?=\s*:)/g) ?? [])].sort();

const presets: readonly (readonly [string, MeowtailPreset])[] = [
  ["journal", journalPreset],
  ["meow", meowPreset],
  ["ottr", ottrPreset],
  ["doodle", doodlePreset],
  ["pine", pinePreset],
  ["iris", irisPreset],
];
// The chat family is included so the comparison covers every rule a theme can carry.
const assemble = (preset: MeowtailPreset) =>
  defineMeowtailTheme({ preset, families: [chatStyles] });
const standard = assemble(standardPreset);
/** Everything after the token declarations: the component, family, base and utility rules. */
const rules = standard.cssText.slice(standard.cssText.indexOf(standardFoundationStyles.text));

test("every preset declares exactly the standard ui roles and paints with the same rules", () => {
  expect(rules.length).toBeGreaterThan(standardFoundationStyles.text.length);
  for (const [name, preset] of presets) {
    const theme = assemble(preset);
    expect({ name, names: declaredNames(theme.cssText) }).toEqual({
      name,
      names: declaredNames(standard.cssText),
    });
    expect({ name, sameRules: theme.cssText.endsWith(rules) }).toEqual({ name, sameRules: true });
    expect(theme.name).toBe(standard.name);
    expect({ name, audit: auditCSS(theme.cssText, standardAuditRules) }).toEqual({
      name,
      audit: [],
    });
  }
});

test("meow changes only colors", () => {
  for (const group of ["type", "space", "icon", "radius", "shadow", "motion", "layout"] as const)
    expect(meowUiTokenValues[group]).toEqual(standardUiTokenValues[group]);
});

test("Iris opens compact and every other preset opens comfortable", () => {
  expect(assemble(irisPreset).defaults.attributes["data-option-meowtail-density"]).toBe("compact");
  for (const [name, preset] of [["standard", standardPreset], ...presets] as const)
    if (name !== "iris")
      expect(assemble(preset).defaults.attributes["data-option-meowtail-density"]).toBe(
        "comfortable",
      );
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
  for (const ink of Object.values(inks)) expect(contrast(ink, surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(focus, surface)).toBeGreaterThanOrEqual(3);
  expect(divider).not.toBe(focus);
});

const rootSelector =
  ':where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"])';

function declarationsInMedia(cssText: string, media: string): Record<string, string> {
  const result: Record<string, string> = {};
  const marker = `${media} {\n    ${rootSelector} {`;
  let from = 0;
  while (true) {
    const start = cssText.indexOf(marker, from);
    if (start < 0) break;
    const bodyStart = start + marker.length;
    const end = cssText.indexOf("\n    }", bodyStart);
    for (const match of cssText.slice(bodyStart, end).matchAll(/(--ui-[a-z0-9-]+):\s*([^;]+);/g)) {
      result[match[1]!] = match[2]!.trim();
    }
    from = end;
  }
  return result;
}

function desktopTypeTokens(cssText: string): Record<string, string> {
  const result: Record<string, string> = {};
  const marker = ':where([data-meowcss-theme="meowtail"]):where(:scope,*) {';
  const start = cssText.indexOf(marker);
  expect(start).toBeGreaterThanOrEqual(0);
  const bodyStart = start + marker.length;
  const end = cssText.indexOf("\n}", bodyStart);
  for (const match of cssText
    .slice(bodyStart, end)
    .matchAll(/(--ui-type-[a-z0-9-]+):\s*([^;]+);/g)) {
    result[match[1]!] = match[2]!.trim();
  }
  return result;
}

const typePairs = [
  ["hero", "--ui-type-hero", "--ui-type-line-hero"],
  ["pageTitle", "--ui-type-page-title", "--ui-type-line-page-title"],
  ["heading", "--ui-type-heading", "--ui-type-line-heading"],
  ["title", "--ui-type-title", "--ui-type-line-title"],
  ["readingSize", "--ui-type-reading-size", "--ui-type-line-reading"],
] as const;

const px = (value: string) => {
  const parsed = Number.parseFloat(value);
  expect(Number.isFinite(parsed), `expected px length, got ${value}`).toBe(true);
  return parsed;
};

test("every preset keeps descending responsive heading scales and synchronized line heights", () => {
  for (const [name, preset] of [["standard", standardPreset], ...presets] as const) {
    const cssText = assemble(preset).cssText;
    const desktop = desktopTypeTokens(cssText);
    const mediumOverrides = declarationsInMedia(
      cssText,
      "@media (min-width: 641px) and (max-width: 1024px)",
    );
    const narrowOverrides = declarationsInMedia(cssText, "@media (max-width: 640px)");

    // Every font-size override in a responsive band must declare its paired line-height token.
    for (const [band, overrides] of [
      ["narrow", narrowOverrides],
      ["medium", mediumOverrides],
    ] as const) {
      for (const [role, sizeToken, lineToken] of typePairs) {
        if (sizeToken in overrides) {
          expect(
            lineToken in overrides,
            `${name} ${band} overrides ${role} without ${lineToken}`,
          ).toBe(true);
        }
      }
    }

    const medium = { ...desktop, ...mediumOverrides };
    const narrow = { ...desktop, ...narrowOverrides };

    for (const [band, tokens] of [
      ["narrow", narrow],
      ["medium", medium],
      ["desktop", desktop],
    ] as const) {
      const hero = px(tokens["--ui-type-hero"]!);
      const h1 = px(tokens["--ui-type-page-title"]!);
      const h2 = px(tokens["--ui-type-heading"]!);
      const h3 = px(tokens["--ui-type-title"]!);
      const reading = px(tokens["--ui-type-reading-size"]!);
      expect(
        hero > h1 && h1 > h2 && h2 > h3 && h3 > reading,
        `${name} ${band} order: ${hero}/${h1}/${h2}/${h3}/${reading}`,
      ).toBe(true);

      for (const [role, sizeToken, lineToken] of typePairs) {
        const size = px(tokens[sizeToken]!);
        const line = px(tokens[lineToken]!);
        const ratio = line / size;
        const min = role === "readingSize" ? 1.5 : 1.1;
        const max = role === "readingSize" ? 1.85 : 1.6;
        expect(ratio >= min && ratio <= max, `${name} ${band} ${role} line ratio ${ratio}`).toBe(
          true,
        );
      }
    }

    for (const [role, sizeToken, lineToken] of typePairs.slice(0, 4)) {
      const sNarrow = px(narrow[sizeToken]!);
      const sMedium = px(medium[sizeToken]!);
      const sDesktop = px(desktop[sizeToken]!);
      expect(sNarrow <= sMedium && sMedium <= sDesktop, `${name} ${role} size progression`).toBe(
        true,
      );
      const lNarrow = px(narrow[lineToken]!);
      const lMedium = px(medium[lineToken]!);
      const lDesktop = px(desktop[lineToken]!);
      expect(lNarrow <= lMedium && lMedium <= lDesktop, `${name} ${role} line progression`).toBe(
        true,
      );
    }
  }
});

test("Journal uses its editorial responsive heading sizes and retains them when composed", () => {
  const expected = {
    narrow: {
      "--ui-type-hero": "32px",
      "--ui-type-line-hero": "38px",
      "--ui-type-page-title": "24px",
      "--ui-type-line-page-title": "30px",
      "--ui-type-heading": "20px",
      "--ui-type-line-heading": "26px",
      "--ui-type-title": "17px",
      "--ui-type-line-title": "24px",
      "--ui-type-reading-size": "16px",
      "--ui-type-line-reading": "26px",
    },
    medium: {
      "--ui-type-hero": "40px",
      "--ui-type-line-hero": "46px",
      "--ui-type-page-title": "30px",
      "--ui-type-line-page-title": "36px",
      "--ui-type-heading": "24px",
      "--ui-type-line-heading": "30px",
      "--ui-type-title": "20px",
      "--ui-type-line-title": "28px",
      "--ui-type-reading-size": "17px",
      "--ui-type-line-reading": "28px",
    },
  };

  for (const theme of [
    defineMeowtailTheme({ preset: journalPreset }),
    defineMeowtailTheme({ preset: journalPreset, radius: "none", density: "compact" }),
    defineMeowtailTheme({
      preset: { ui: journalPreset.ui, defaults: journalPreset.defaults },
      radius: "none",
    }),
  ]) {
    expect(declarationsInMedia(theme.cssText, "@media (max-width: 640px)")).toMatchObject(
      expected.narrow,
    );
    expect(
      declarationsInMedia(theme.cssText, "@media (min-width: 641px) and (max-width: 1024px)"),
    ).toMatchObject(expected.medium);
  }
});
