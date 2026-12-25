import { defineTheme, type CSSFragment, type ScopedTokens } from "meowcss/meowjsx";
import type { ThemeDefinition, TokenSet } from "meowcss";
import {
  baseStyles,
  cornerShapeStyles,
  foundationStyles,
  responsiveTypeStyles,
} from "./base.styles";
import type { ThemeDecoration } from "./compose";
import type { ThemeFamily, ThemeFamilyName } from "./families";
import {
  getPresetDecorationStyles,
  getPresetResponsiveType,
  standardOptions,
  standardResponsiveType,
  uiTokens,
  type UiTokenValues,
} from "./tokens";
import { utilityStyles } from "./utilities";

/** The ui token values and the default selection a theme starts from. */
export interface MeowtailPreset {
  readonly ui: TokenSet;
  readonly values?: UiTokenValues;
  readonly decoration?: ThemeDecoration;
  readonly defaults: {
    readonly scheme: "light" | "dark" | "auto";
    readonly density: "comfortable" | "compact";
  };
}

/** The standard values: neutral surfaces, one blue accent, comfortable density. */
export const standardPreset: MeowtailPreset = {
  ui: uiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

/** A Meowtail theme: the assembled CSS and the families it carries. */
export interface MeowtailTheme extends ThemeDefinition {
  readonly families: readonly ThemeFamilyName[];
}

/** A CSS fragment paired with its canonical cascade position from `defineMeowtailTheme`. */
export interface OrderedStyleEntry {
  readonly order: number;
  readonly style: CSSFragment;
}

/** A token set paired with its canonical declaration order from `defineMeowtailTheme`. */
export interface OrderedTokenEntry {
  readonly order: number;
  readonly token: TokenSet | ScopedTokens;
}

/**
 * A self-contained, tree-shakeable style group for opt-in theme assembly via
 * `assembleMeowtailTheme`. Each group carries its own required shared dependencies and tokens
 * using canonical `defineMeowtailTheme` cascade indices, without a central registry.
 */
export interface MeowtailStyleGroup {
  /** Component and pre-family shared fragments, placed after foundation and corner-shape rules. */
  readonly components: readonly OrderedStyleEntry[];
  /** Post-family shared fragments (such as `actionRowStyles`), placed after family components. */
  readonly shared?: readonly OrderedStyleEntry[];
  /** Extra token sets required by the group's fragments (such as `alertTokens`). */
  readonly tokens?: readonly OrderedTokenEntry[];
}

/** Options for `assembleMeowtailTheme`. */
export interface AssembleMeowtailThemeConfig {
  /** Built-in preset or custom preset created with `createMeowtailPreset`. Defaults to `standardPreset`. */
  preset?: MeowtailPreset;
  /** Static opt-in style groups (such as `buttonStyleGroup`, `formStyleGroup`, `tableStyleGroup`). */
  groups?: readonly MeowtailStyleGroup[];
  /** Optional theme families (such as `chatStyles`). */
  families?: readonly ThemeFamily[];
  /** Host-defined token sets, placed after preset, family and group tokens. */
  tokens?: readonly (TokenSet | ScopedTokens)[];
  /** Host CSS fragments, placed after component, family, base and decoration rules, before utilities. */
  styles?: readonly CSSFragment[];
}

function collectOrderedStyles(
  entries: readonly OrderedStyleEntry[],
  initial: readonly OrderedStyleEntry[] = [],
): CSSFragment[] {
  const byFragment = new Map<CSSFragment, number>();
  for (const entry of initial) {
    const existing = byFragment.get(entry.style);
    if (existing === undefined || entry.order < existing) {
      byFragment.set(entry.style, entry.order);
    }
  }
  for (const entry of entries) {
    const existing = byFragment.get(entry.style);
    if (existing === undefined || entry.order < existing) {
      byFragment.set(entry.style, entry.order);
    }
  }
  return [...byFragment.entries()].sort((a, b) => a[1] - b[1]).map(([style]) => style);
}

function collectTokens(
  presetUi: TokenSet,
  families: readonly ThemeFamily[],
  groups: readonly MeowtailStyleGroup[],
  hostTokens: readonly (TokenSet | ScopedTokens)[],
): (TokenSet | ScopedTokens)[] {
  const seen = new Set<TokenSet | ScopedTokens>([presetUi]);
  const result: (TokenSet | ScopedTokens)[] = [presetUi];
  const ordered = new Map<TokenSet | ScopedTokens, number>();
  for (const family of families) {
    for (const token of family.tokens ?? []) {
      const existing = ordered.get(token);
      if (existing === undefined || 0 < existing) ordered.set(token, 0);
    }
  }
  for (const group of groups) {
    for (const entry of group.tokens ?? []) {
      const existing = ordered.get(entry.token);
      if (existing === undefined || entry.order < existing) {
        ordered.set(entry.token, entry.order);
      }
    }
  }
  for (const [token] of [...ordered.entries()].sort((a, b) => a[1] - b[1])) {
    if (seen.has(token)) continue;
    seen.add(token);
    result.push(token);
  }
  for (const token of hostTokens) {
    if (seen.has(token)) continue;
    seen.add(token);
    result.push(token);
  }
  return result;
}

/**
 * Assembles a minimal, tree-shakeable Meowtail theme from static opt-in style groups without
 * pulling in the full `coreComponentStyles` list, unused presets or unused token sets.
 *
 * The shared theme shell (`responsiveTypeStyles`, `foundationStyles`, `cornerShapeStyles`,
 * `baseStyles`, preset decoration rules and `utilityStyles`) is always included, shared fragments
 * and token sets are deduplicated by reference, and every rule keeps its exact canonical cascade
 * order relative to `defineMeowtailTheme`.
 *
 * For recipe axis overrides (`palette`, `size`, `radius`, `shadow`, `decoration`, `density`),
 * pass a preset created with `createMeowtailPreset`.
 *
 * ```ts
 * const theme = assembleMeowtailTheme({ groups: [buttonStyleGroup] });
 * ```
 */
/* @__NO_SIDE_EFFECTS__ */
export function assembleMeowtailTheme(config: AssembleMeowtailThemeConfig = {}): MeowtailTheme {
  const preset = config.preset ?? standardPreset;
  const groups = config.groups ?? [];
  const families = config.families ?? [];
  const responsiveType = getPresetResponsiveType(preset.ui) ?? standardResponsiveType;
  const decoration = getPresetDecorationStyles(preset.ui);
  const components = collectOrderedStyles(
    groups.flatMap((group) => group.components),
    [
      { order: 0, style: foundationStyles },
      { order: 1, style: cornerShapeStyles },
    ],
  );
  const shared = collectOrderedStyles(groups.flatMap((group) => group.shared ?? []));
  const tokens = collectTokens(preset.ui, families, groups, config.tokens ?? []);
  const theme = defineTheme({
    options: standardOptions,
    defaults: preset.defaults,
    tokens,
    styles: [
      responsiveTypeStyles(responsiveType),
      ...components,
      ...families.flatMap((family) => family.components),
      ...shared,
      ...families.flatMap((family) => family.shared),
      ...families.flatMap((family) => family.composites),
      baseStyles,
      ...(decoration ? [decoration] : []),
      ...(config.styles ?? []),
      utilityStyles,
    ],
  });
  return Object.freeze({ ...theme, families: families.map((family) => family.name) });
}
