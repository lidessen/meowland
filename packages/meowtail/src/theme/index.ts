// Re-export `cn` and import non-CSS token modules before style modules so tailwind-merge and
// preset data do not fragment CSS templates across gzip's 32KB sliding window.
export { cn, type CnInput } from "./cn";
import { createMeowtailPreset, themeDecorations, type ThemeRecipe } from "./compose";
import { defineTheme, type CSSFragment, type ScopedTokens } from "meowcss/meowjsx";
import type { ThemeFamily } from "./families";
import type { TokenSet } from "meowcss";
import {
  standardOptions,
  standardResponsiveType,
  getPresetResponsiveType,
  getPresetDecorationStyles,
  getPresetUiTokenValues,
} from "./tokens";
import { chatTokens } from "./chat/tokens";
import { alertTokens } from "./shared/alert.tokens";
// Preset modules carry their token modules; keep token modules ahead of style modules so CSS
// templates stay contiguous across gzip's 32KB sliding window.
import { journalPreset } from "../themes/journal";
import { ottrPreset } from "../themes/ottr";
import { doodlePreset } from "../themes/doodle";
import { basePreset } from "../themes/base";
import { pinePreset } from "../themes/pine";
import { irisPreset } from "../themes/iris";
import { meowPreset } from "../themes/meow";
import { codeHighlightTokens } from "./shared/code-highlight.tokens";
import { chartTokens } from "./shared/chart.tokens";
import { standardPreset, type MeowtailPreset, type MeowtailTheme } from "./assemble";
import { baseStyles, responsiveTypeStyles } from "./base.styles";
import { utilityStyles } from "./utilities";
import { coreComponentStyles } from "./core-styles";
import { stateBadgeStyles } from "./shared/state-badge.styles";
import { actionRowStyles } from "./shared/action-row.styles";

export {
  defineUiTokens,
  standardCompactDensity,
  standardOptions,
  standardUiTokenValues,
  uiTokens,
  logoTokens,
  type TokenValues,
  type UiTokenValues,
} from "./tokens";
export { chatTokens } from "./chat/tokens";
export {
  journalFonts,
  journalUiTokenValues,
  journalUiTokens,
  type ThemeFont,
} from "./journal.tokens";
export { baseUiTokenValues, baseUiTokens } from "../themes/base";
export { meowUiTokenValues, meowUiTokens } from "./meow.tokens";
export { ottrUiTokenValues, ottrUiTokens } from "./ottr.tokens";
export { doodleFonts, doodleUiTokenValues, doodleUiTokens } from "./doodle.tokens";
export { pineFonts, pineUiTokenValues, pineUiTokens } from "./pine.tokens";
export { irisFonts, irisUiTokenValues, irisUiTokens } from "./iris.tokens";
export {
  createMeowtailPreset,
  composeUiTokenValues,
  themeSizes,
  themeRadii,
  themeShadows,
  themePalettes,
  themeDecorations,
  type ThemeSize,
  type ThemeRadius,
  type ThemeShadow,
  type ThemePalette,
  type ThemeDecoration,
  type ThemeRecipe,
} from "./compose";
export { ui, utilityStyles } from "./utilities";
export { chartTokens } from "./shared/chart.tokens";

export { chatStyles } from "./chat/family";
export type { ThemeFamily, ThemeFamilyName } from "./families";
export {
  assembleMeowtailTheme,
  standardPreset,
  type AssembleMeowtailThemeConfig,
  type MeowtailPreset,
  type MeowtailStyleGroup,
  type MeowtailTheme,
  type OrderedStyleEntry,
  type OrderedTokenEntry,
} from "./assemble";
export {
  buttonStyleGroup,
  cardStyleGroup,
  dataDisplayStyleGroup,
  formStyleGroup,
  layoutStyleGroup,
  pageShellStyleGroup,
  statusStyleGroup,
  tableStyleGroup,
} from "./groups";

export { basePreset, journalPreset, meowPreset, ottrPreset, doodlePreset, pinePreset, irisPreset };

/**
 * Assembles a Meowtail theme: a preset's values, the core component rules, the families an app
 * renders and the host's own tokens and fragments. The order is fixed by assembly: core
 * components, family components, shared rules, family composites, base rules, host styles and
 * the utility catalog last, so an explicit `className` still overrides everything. One assembly
 * keeps one token identity; do not build a second theme from copied token objects.
 *
 * ```ts
 * const theme = defineMeowtailTheme({ preset: irisPreset, families: [chatStyles] });
 * ```
 */
/* @__NO_SIDE_EFFECTS__ */
export function defineMeowtailTheme(
  config: {
    preset?: MeowtailPreset;
    palette?: ThemeRecipe["palette"];
    size?: ThemeRecipe["size"];
    radius?: ThemeRecipe["radius"];
    shadow?: ThemeRecipe["shadow"];
    decoration?: ThemeRecipe["decoration"];
    density?: ThemeRecipe["density"];
    families?: readonly ThemeFamily[];
    tokens?: readonly (TokenSet | ScopedTokens)[];
    styles?: readonly CSSFragment[];
  } = {},
): MeowtailTheme {
  const original = config.preset ?? standardPreset;
  const hasAxes = [
    config.palette,
    config.size,
    config.radius,
    config.shadow,
    config.decoration,
    config.density,
  ].some((value) => value !== undefined);
  const base = hasAxes ? (original.values ?? getPresetUiTokenValues(original.ui)) : undefined;
  if (hasAxes && !base) throw new Error("Composing a custom preset requires its values");
  const preset = hasAxes
    ? createMeowtailPreset({
        base,
        palette: config.palette,
        size: config.size,
        radius: config.radius,
        shadow: config.shadow,
        decoration: config.decoration,
        density: config.density ?? original.defaults.density,
      })
    : original;
  const responsiveType = getPresetResponsiveType(original.ui) ?? standardResponsiveType;
  const decoration = preset.decoration
    ? themeDecorations[preset.decoration].styles
    : getPresetDecorationStyles(original.ui);
  const families = config.families ?? [];
  const theme = defineTheme({
    options: standardOptions,
    defaults: preset.defaults,
    tokens: [
      preset.ui,
      chatTokens,
      alertTokens,
      ...(original.contentTokens ?? [codeHighlightTokens, chartTokens]),
      ...(config.tokens ?? []),
    ],
    styles: [
      // Per-theme responsive type overrides sit right after the base tokens and before the shared floor.
      responsiveTypeStyles(responsiveType),
      ...coreComponentStyles,
      ...families.flatMap((family) => family.components),
      // One state badge and one fit rule for action rows, after every family that places them.
      stateBadgeStyles,
      actionRowStyles,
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

/** The floor every Meowland region starts from; an extended theme places it first. */
export { foundationStyles as standardFoundationStyles } from "./base.styles";
export { standardAuditRules } from "./audit";
