import { css, type CSSFragment } from "meowcss/meowjsx";
import {
  defineUiTokens,
  getPresetResponsiveTypeForValues,
  setPresetDecorationStyles,
  setPresetResponsiveType,
  standardUiTokenValues,
  uiTokens,
  type UiTokenValues,
} from "./tokens";
import { irisUiTokenValues } from "./iris.tokens";
import { meowUiTokenValues } from "./meow.tokens";
import { pineUiTokenValues } from "./pine.tokens";
import { journalUiTokenValues } from "./journal.tokens";
import { doodleUiTokenValues } from "./doodle.tokens";
import { ottrUiTokenValues } from "./ottr.tokens";
import type { MeowtailPreset } from "./assemble";

export type ThemeSize = "compact" | "default" | "relaxed";
export type ThemeRadius = "none" | "sm" | "md" | "lg" | "pill";
export type ThemeShadow = "flat" | "subtle" | "elevated" | "ink";
export type ThemePalette = "neutral" | "iris" | "meow" | "pine" | "journal" | "doodle" | "ottr";
export type ThemeDecoration = "none" | "hairline" | "glow" | "sketch" | "editorial" | "glass";
export interface ThemeRecipe {
  base?: UiTokenValues;
  palette?: ThemePalette;
  size?: ThemeSize;
  radius?: ThemeRadius;
  shadow?: ThemeShadow;
  decoration?: ThemeDecoration;
  density?: "comfortable" | "compact";
}

export const themeSizes = {
  compact: {
    control: { small: "26px", regular: "32px", large: "38px" },
    type: { body: "13px", leading: "1.5384615385", line: { body: "20px" } },
    space: {
      group: "6px",
      section: "16px",
      panel: "16px",
      prose: "10px",
      insetBlock: "8px",
      insetInline: "12px",
      pageBlock: "24px",
      pageInline: "28px",
      pageBlockCompact: "16px",
      pageInlineCompact: "12px",
    },
  },
  default: {
    control: { small: "28px", regular: "36px", large: "42px" },
    type: { body: "14px", leading: "1.5714285714", line: { body: "22px" } },
    space: {
      group: "8px",
      section: "20px",
      panel: "20px",
      prose: "12px",
      insetBlock: "12px",
      insetInline: "16px",
      pageBlock: "32px",
      pageInline: "40px",
      pageBlockCompact: "20px",
      pageInlineCompact: "16px",
    },
  },
  relaxed: {
    control: { small: "32px", regular: "40px", large: "44px" },
    type: { body: "15px", leading: "1.6", line: { body: "24px" } },
    space: {
      group: "10px",
      section: "24px",
      panel: "24px",
      prose: "14px",
      insetBlock: "14px",
      insetInline: "18px",
      pageBlock: "40px",
      pageInline: "48px",
      pageBlockCompact: "24px",
      pageInlineCompact: "18px",
    },
  },
} as const;

export const themeRadii = {
  none: {
    xs: "0px",
    sm: "0px",
    md: "0px",
    lg: "0px",
    xl: "0px",
    xxl: "0px",
    control: "0px",
    controlSmall: "0px",
    field: "0px",
    row: "0px",
    card: "0px",
    panel: "0px",
    overlay: "0px",
    dialog: "0px",
  },
  sm: { xs: "2px", sm: "4px", md: "4px", lg: "6px", xl: "8px", xxl: "10px" },
  md: { xs: "4px", sm: "6px", md: "8px", lg: "8px", xl: "12px", xxl: "16px" },
  lg: { xs: "4px", sm: "6px", md: "8px", lg: "10px", xl: "14px", xxl: "20px" },
  pill: {
    xs: "6px",
    sm: "8px",
    md: "10px",
    lg: "12px",
    xl: "16px",
    xxl: "22px",
    control: "999px",
    controlSmall: "999px",
    field: "999px",
    row: "12px",
    card: "14px",
    panel: "16px",
    overlay: "16px",
    dialog: "20px",
  },
} as const;

const none = ["none", "none"] as const;
const ink = ["2px 2px 0 rgb(34 30 25 / 85%)", "2px 2px 0 rgb(0 0 0 / 65%)"] as const;
export const themeShadows = {
  flat: {
    raised: none,
    field: none,
    action: none,
    filled: none,
    float: ["0 0 0 1px rgb(0 0 0 / 8%)", "0 0 0 1px rgb(255 255 255 / 12%)"],
  },
  subtle: standardUiTokenValues.shadow,
  elevated: {
    raised: [
      "0 4px 12px rgb(0 0 0 / 10%)",
      "inset 0 1px 0 rgb(255 255 255 / 10%), 0 4px 12px rgb(0 0 0 / 40%)",
    ],
    action: [
      "0 2px 5px rgb(0 0 0 / 15%)",
      "inset 0 1px 0 rgb(255 255 255 / 12%), 0 2px 5px rgb(0 0 0 / 40%)",
    ],
    filled: [
      "0 3px 6px rgb(0 0 0 / 20%)",
      "inset 0 1px 0 rgb(255 255 255 / 18%), 0 3px 6px rgb(0 0 0 / 45%)",
    ],
    dock: [
      "0 12px 30px rgb(0 0 0 / 18%)",
      "inset 0 1px 0 rgb(255 255 255 / 10%), 0 12px 30px rgb(0 0 0 / 55%)",
    ],
    float: [
      "0 16px 40px rgb(0 0 0 / 20%)",
      "inset 0 1px 0 rgb(255 255 255 / 12%), 0 16px 40px rgb(0 0 0 / 60%)",
    ],
  },
  ink: { raised: ink, action: ink, filled: ink, float: ink },
} satisfies Record<ThemeShadow, Partial<UiTokenValues["shadow"]>>;

/* @__NO_SIDE_EFFECTS__ */
function palette(values: UiTokenValues) {
  const { surface, line, ink, state, action, accent, status, terminal, inverse, marker, glyph } =
    values;
  const { width: _width, raisedWidth: _raisedWidth, ...colors } = line;
  return {
    surface,
    line: colors,
    ink,
    state,
    action,
    accent,
    status,
    terminal,
    inverse,
    marker,
    glyph: { selectChevron: glyph.selectChevron },
  };
}
export const themePalettes = {
  neutral: palette(standardUiTokenValues),
  iris: palette(irisUiTokenValues),
  meow: palette(meowUiTokenValues),
  pine: palette(pineUiTokenValues),
  journal: palette(journalUiTokenValues),
  doodle: palette(doodleUiTokenValues),
  ottr: palette(ottrUiTokenValues),
};

const glowStyles = css`
  :where([data-meowcss-theme="meowtail"] [data-slot="card"]:focus-within) {
    border-color: ${uiTokens.accent.line};
  }
`;
const sketchStyles = css`
  :where([data-meowcss-theme="meowtail"] [data-slot="separator"]) {
    border-style: dashed;
  }
`;
const glassStyles = css`
  :where([data-meowcss-theme="meowtail"] [data-slot="card"]) {
    backdrop-filter: ${uiTokens.effect.backdrop};
  }
`;
type DecorationValues = {
  line?: Partial<UiTokenValues["line"]>;
  button?: Partial<UiTokenValues["button"]>;
  type?: Partial<UiTokenValues["type"]>;
  canvas?: Partial<UiTokenValues["canvas"]>;
  effect?: Partial<UiTokenValues["effect"]>;
  styles?: CSSFragment;
};
export const themeDecorations: Record<ThemeDecoration, DecorationValues> = {
  none: {},
  hairline: { line: { width: "1px" }, button: { outlineStroke: "1px", pressOffset: "0px" } },
  glow: {
    canvas: { wash: `radial-gradient(ellipse at top, ${uiTokens.accent.soft}, transparent 70%)` },
    styles: glowStyles,
  },
  sketch: {
    line: { width: "1.5px", raisedWidth: "1.5px" },
    button: { filledStroke: "1.5px", outlineStroke: "1.5px", pressOffset: "1.5px" },
    styles: sketchStyles,
  },
  editorial: { type: { quoteStyle: "italic", trackingCaps: "0.08em" } },
  glass: { effect: { backdrop: "blur(20px) saturate(1.8)" }, styles: glassStyles },
} as const;

/* @__NO_SIDE_EFFECTS__ */
export function composeUiTokenValues(recipe: ThemeRecipe = {}): UiTokenValues {
  const base = recipe.base ?? standardUiTokenValues;
  const colors = recipe.palette ? themePalettes[recipe.palette] : undefined;
  const size = recipe.size ? themeSizes[recipe.size] : undefined;
  const decoration: DecorationValues = recipe.decoration ? themeDecorations[recipe.decoration] : {};
  const shadow = { ...base.shadow, ...(recipe.shadow ? themeShadows[recipe.shadow] : {}) };
  if (recipe.decoration === "glow" || recipe.decoration === "glass") {
    const rim = [
      "inset 0 1px 0 rgb(255 255 255 / 55%)",
      "inset 0 1px 0 rgb(255 255 255 / 18%)",
    ] as const;
    for (const role of ["raised", "float"] as const) {
      const original = shadow[role];
      const pair = typeof original === "string" ? [original, original] : original;
      shadow[role] = pair.map((value, index) =>
        value === "none" ? rim[index]! : `${rim[index]}, ${value}`,
      ) as [string, string];
    }
  }
  return {
    ...base,
    ...colors,
    line: { ...base.line, ...colors?.line, ...decoration.line },
    glyph: { ...base.glyph, ...colors?.glyph },
    control: { ...base.control, ...size?.control },
    space: { ...base.space, ...size?.space },
    type: {
      ...base.type,
      ...size?.type,
      ...decoration.type,
      line: { ...base.type.line, ...size?.type.line },
    },
    radius: {
      ...base.radius,
      ...(recipe.radius ? { ...standardUiTokenValues.radius, ...themeRadii[recipe.radius] } : {}),
    },
    shadow,
    button: { ...base.button, ...decoration.button },
    canvas: { ...base.canvas, ...decoration.canvas },
    effect: { ...base.effect, ...decoration.effect },
  };
}

export function createMeowtailPreset(recipe: ThemeRecipe = {}): MeowtailPreset {
  const values = composeUiTokenValues(recipe);
  const ui = defineUiTokens(values);
  const responsive = recipe.base ? getPresetResponsiveTypeForValues(recipe.base) : undefined;
  if (responsive) setPresetResponsiveType(ui, responsive);
  const decoration = recipe.decoration ? themeDecorations[recipe.decoration] : undefined;
  if (decoration?.styles) setPresetDecorationStyles(ui, decoration.styles);
  return {
    ui,
    defaults: { scheme: "auto", density: recipe.density ?? "comfortable" },
    values,
    decoration: recipe.decoration,
  };
}
