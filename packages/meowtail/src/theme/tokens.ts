import {
  defineOptions,
  defineTokens,
  tokenRef,
  type TokenRefs,
  type TokenSet,
  type TokenTree,
} from "meowcss";
import type { CSSFragment } from "meowcss/meowjsx";

// A component role can inherit a palette role while remaining independently overridable.
const uiRole = (...path: string[]) => String(tokenRef("ui", ...path));
const codeRole = (...path: string[]) => String(tokenRef("code-highlight", ...path));

/** Encodes the shared dropdown chevron SVG as a CSS data URI for a hex ink color. */
/* @__NO_SIDE_EFFECTS__ */
export function selectChevron(ink: string): string {
  const hex = ink.startsWith("#") ? ink.slice(1) : ink;
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23${hex}' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
}

/**
 * Shared standard-theme parameters; scheme is built in. `density` resolves to token values
 * (body size, control height, panel spacing), so a host sets it instead of redefining roles.
 */
export const standardOptions = defineOptions("meowtail", {
  density: ["comfortable", "compact"],
});

/**
 * The design system in one tree. Every value a theme file paints with is one of
 * these roles; a theme file never writes a literal color, size or duration.
 * Colors are literal [light, dark] pairs and never reference another token, so a
 * nested scheme region resolves its own value. CSS names are `--ui-<group>-<key>`.
 * The rules for each group live in packages/meowtail/AGENTS.md ("Design system").
 */
export const standardUiTokenValues = {
  /**
   * The surface ladder. Every background is one rung; each rung has one edge rule.
   * Dark lightness steps up with elevation; a field is recessed, so it is darker
   * than raised. `tint` is a translucent fill for marks on any rung; `knockout` is
   * the color behind a halo or cutout (a host overrides it per surface); `scrim`
   * dims the page under a modal. The last three are not rungs.
   */
  surface: {
    canvas: ["#fafafa", "#121212"],
    reading: ["#ffffff", "#121212"],
    raised: ["#ffffff", "#1a1a1a"],
    overlay: ["#ffffff", "#202020"],
    fill: ["#f2f2f2", "#242424"],
    field: ["#ffffff", "#161616"],
    tint: ["rgb(0 0 0 / 5%)", "rgb(255 255 255 / 8%)"],
    knockout: ["#ffffff", "#1a1a1a"],
    scrim: ["rgb(0 0 0 / 24%)", "rgb(0 0 0 / 50%)"],
    /**
     * Translucent chrome that floats over scrolling content (a phone tab bar). Only floating
     * chrome paints it, and always through `ui.surface.glass`, which adds a solid fallback.
     */
    glass: ["rgb(255 255 255 / 72%)", "rgb(26 26 26 / 72%)"],
  },
  /** Effects a surface asks of what is behind it. `backdrop` is the glass blur and saturation. */
  effect: { backdrop: "blur(18px) saturate(1.6)" },
  /** Decorative canvas layers never replace the readable background color. */
  canvas: { wash: "none", selection: "revert" },
  /** Non-semantic illustration fills; never use these to communicate outcome. */
  marker: {
    blue: ["#cce7fa", "#254359"],
    ochre: ["#f4e6b6", "#4c3d24"],
    coral: ["#f6cbc1", "#59322d"],
  },
  /** The ink edge stays independent of the shadow that collapses when pressed. */
  button: {
    filledStroke: "0px",
    outlineStroke: uiRole("line", "width"),
    pressOffset: "0.5px",
    filledPressed: "none",
    outlinePressed: uiRole("shadow", "pressed"),
  },
  /** A terminal can keep its own contrast and syntax colors regardless of the host scheme. */
  terminal: {
    surface: uiRole("surface", "fill"),
    ink: uiRole("ink", "primary"),
    muted: uiRole("ink", "tertiary"),
    command: uiRole("ink", "primary"),
    prompt: uiRole("ink", "tertiary"),
    divider: uiRole("line", "divider"),
    focus: uiRole("state", "focus"),
    danger: uiRole("status", "danger"),
    success: uiRole("status", "success"),
    warning: uiRole("status", "warning"),
    info: uiRole("status", "info"),
    reference: codeRole("function"),
  },
  /** Tooltip and toast: a dark surface in both schemes. */
  inverse: {
    surface: ["#262626", "#404040"],
    ink: "#ffffff",
    action: "#93c5fd",
  },
  /**
   * Lines have three jobs: `edge` outlines a raised or overlay surface and splits
   * regions on the canvas; `divider` separates rows inside one surface; `control`
   * bounds what the reader operates, `controlHover` under the pointer.
   */
  line: {
    width: "1px",
    raisedWidth: uiRole("line", "width"),
    edge: ["rgb(0 0 0 / 8%)", "rgb(255 255 255 / 9%)"],
    divider: ["rgb(0 0 0 / 6%)", "rgb(255 255 255 / 6%)"],
    control: ["rgb(0 0 0 / 12%)", "rgb(255 255 255 / 13%)"],
    controlHover: ["rgb(0 0 0 / 24%)", "rgb(255 255 255 / 26%)"],
  },
  /**
   * Text: primary for content, secondary for supporting copy and placeholders,
   * tertiary for captions and metadata (still 4.5:1 on fill), chip for text on a
   * neutral chip. A quieter state of the same thing fades its ink with color-mix
   * instead of switching role.
   */
  ink: {
    primary: ["#0a0a0a", "#fafafa"],
    secondary: ["#636363", "#a3a3a3"],
    tertiary: ["#6e6e6e", "#8f8f8f"],
    chip: ["#636363", "#d4d4d4"],
    /** Long-form copy in Prose; headings inside it keep `primary`. */
    reading: ["#0a0a0a", "#fafafa"],
  },
  /** Translucent overlays that work on any rung, plus focus. */
  state: {
    hover: ["rgb(0 0 0 / 4.5%)", "rgb(255 255 255 / 7%)"],
    active: ["rgb(0 0 0 / 8%)", "rgb(255 255 255 / 12%)"],
    focus: ["#2563eb", "#60a5fa"],
    focusRing: ["rgb(37 99 235 / 20%)", "rgb(96 165 250 / 28%)"],
  },
  /** Filled actions: the main action is black or white; danger carries a white label. */
  action: {
    primary: ["#0a0a0a", "#fafafa"],
    primaryHover: ["#262626", "#e5e5e5"],
    onPrimary: ["#ffffff", "#0a0a0a"],
    soft: ["#f0f0f0", "#333333"],
    danger: ["#b91c1c", "#f25a5a"],
    onDanger: ["#ffffff", "#0a0a0a"],
  },
  /**
   * One size ladder for every single-line control, so a field, a select and a
   * button in one row share a height and a center line. `inset` pads ordinary
   * controls, `fieldInset` the text inside field surfaces; `thumb` is the raised
   * segment in a Tabs or SegmentedControl track and `knob` a switch handle.
   */
  control: {
    small: "28px",
    regular: "36px",
    large: "44px",
    inset: "8px",
    fieldInset: "12px",
    trackInset: "3px",
    thumb: ["#ffffff", "#4a4a4a"],
    knob: ["#ffffff", "#a3a3a3"],
  },
  /** Accent marks what is happening now and where the reader is. */
  accent: {
    base: ["#2563eb", "#60a5fa"],
    soft: ["#eff4ff", "rgb(96 165 250 / 14%)"],
    selected: ["#ebf1fe", "rgb(96 165 250 / 15%)"],
    ink: ["#1d4ed8", "#93c5fd"],
    line: ["rgb(37 99 235 / 28%)", "rgb(96 165 250 / 30%)"],
    halo: ["rgb(37 99 235 / 28%)", "rgb(96 165 250 / 30%)"],
  },
  /**
   * One color per status, readable as text and used for markers too; halos and
   * tints derive from it with color-mix. `unknown` is the hollow marker for states
   * nobody verified.
   */
  status: {
    info: ["#2563eb", "#60a5fa"],
    success: ["#15803d", "#4ade80"],
    warning: ["#a85c00", "#f0a04b"],
    danger: ["#c81e1e", "#f25a5a"],
    unknown: ["#a3a3a3", "#737373"],
    /**
     * Soft fills for a chip, callout or plan badge of that status; the matching ink reads on them.
     * Translucent, so they work on any rung. Accent has `accent.soft`.
     */
    infoSoft: ["rgb(37 99 235 / 6%)", "rgb(96 165 250 / 12%)"],
    successSoft: ["rgb(21 128 61 / 6%)", "rgb(74 222 128 / 12%)"],
    warningSoft: ["rgb(168 92 0 / 6%)", "rgb(240 160 75 / 12%)"],
    dangerSoft: ["rgb(200 30 30 / 6%)", "rgb(242 90 90 / 12%)"],
  },
  /** The type ramp: sizes, the line box of each size, and weights. */
  type: {
    sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif',
    /** Titles and headings: page, section, card, dialog and long-form headings. */
    display:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif',
    /** Long-form reading copy in Prose; controls and compact UI text stay on `sans`. */
    reading:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif',
    mono: '"SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, Courier, "PingFang SC", "Microsoft YaHei"',
    /** Key caps, compact counts and small-caps group labels. */
    micro: "11px",
    caption: "12px",
    /** Monospace text in code, output and JSON views. */
    code: "12px",
    /** Compact UI text: menus, tooltips, small rows, bar notices. */
    label: "13px",
    body: "14px",
    /** Long-form reading copy in Prose, on `line.reading`. */
    readingSize: "14px",
    title: "16px",
    heading: "20px",
    pageTitle: "24px",
    /** Marketing-level titles, such as a docs home page. No library component uses it. */
    hero: "40px",
    /**
     * The line box each size sits on, on a 2px rhythm. `bodyCompact` is body text in dense rows
     * (menus, options, toggles) that keep a 20px line; `reading` is long-form copy.
     */
    line: {
      micro: "16px",
      caption: "18px",
      code: "18px",
      label: "20px",
      bodyCompact: "20px",
      body: "22px",
      reading: "24px",
      title: "24px",
      heading: "28px",
      pageTitle: "32px",
      hero: "48px",
    },
    /** Regular for reading, medium for controls and labels, semibold for titles. */
    weight: {
      regular: "400",
      medium: "500",
      semibold: "600",
      /** Titles set in the `display` face: page, section, card, dialog and Prose headings. */
      display: "600",
    },
    /**
     * Unitless body leading (22/14), inherited by the root and by component roots; children that
     * only change the size keep a proportional line. Fixed boxes use `line.*`.
     */
    leading: "1.5714285714",
    /** Titles at `title` and above close up slightly. */
    /** The smallest size iOS edits without zooming; a touch field never goes below it. */
    touchField: "16px",
    trackingTight: "-0.01em",
    /** The small-caps group label. */
    trackingCaps: "0.04em",
    /** The font style of quotations in reading content. */
    quoteStyle: "normal",
  },
  /** Spacing by relationship: within a group, between related areas, at a container edge. */
  space: {
    group: "8px",
    section: "20px",
    panel: "24px",
    /** Between blocks of reading content. */
    prose: "12px",
    /** Inset of a compact object (task list, work card, resource row): block, then inline. */
    insetBlock: "12px",
    insetInline: "16px",
    pageBlock: "36px",
    pageInline: "48px",
    pageBlockCompact: "20px",
    pageInlineCompact: "16px",
  },
  /** Glyph sizes: small for chevrons and markers inside rows, size for ordinary icons, large for prominent actions and tiles. */
  icon: {
    small: "14px",
    size: "16px",
    large: "18px",
    stroke: "1.75",
  },
  /**
   * Radii. The ladder is by element size: xs marks and key caps, sm tags, md 24-32px elements
   * and items in floating panels, lg 36-44px controls, xl surfaces, xxl dialogs and large
   * floating sheets. The roles below name what is rounded; each defaults to a ladder step, so a
   * theme that only tunes the ladder keeps working, and a theme that wants pill controls sets
   * `control`, `controlSmall` and `field` to `full`. Component files paint with a role where
   * one fits and with the ladder for marks, tracks and parts of one geometry.
   */
  radius: {
    xs: "4px",
    sm: "6px",
    md: "8px",
    lg: "10px",
    xl: "14px",
    xxl: "22px",
    /** Capsules: badges, tags, pills, tracks and round floating buttons. */
    full: "999px",
    /** Buttons, toggles and segmented controls at the regular and large sizes. */
    control: uiRole("radius", "lg"),
    /** Buttons and segmented controls at the small size. */
    controlSmall: uiRole("radius", "md"),
    /** Input, Textarea, NativeSelect, Select, SearchInput, NumberInput. */
    field: uiRole("radius", "lg"),
    /** A selectable or linked row: Item and navigation items. */
    row: uiRole("radius", "lg"),
    /** A raised in-flow surface: Card, ItemGroup, TaskList, ResourceCard, Table. */
    card: uiRole("radius", "xl"),
    /** The inset content panel of a PageFrame. */
    panel: uiRole("radius", "xl"),
    /** A popover, menu or toast. */
    overlay: uiRole("radius", "xl"),
    /** A dialog or the command palette. */
    dialog: uiRole("radius", "xxl"),
  },
  /** Depth by role; each role takes one shadow and nothing else. */
  shadow: {
    /** In-flow surfaces are flat in light; a faint top highlight separates them in dark. */
    raised: ["none", "inset 0 1px 0 rgb(255 255 255 / 3%)"],
    field: ["0 1px 1px rgb(0 0 0 / 2%)", "none"],
    action: [
      "0 1px 2px rgb(0 0 0 / 3.5%)",
      "inset 0 1px 0 rgb(255 255 255 / 6%), 0 1px 2px rgb(0 0 0 / 22%)",
    ],
    filled: [
      "inset 0 1px 0 rgb(255 255 255 / 14%), 0 1px 2px rgb(0 0 0 / 10%)",
      "inset 0 1px 0 rgb(255 255 255 / 12%), 0 1px 2px rgb(0 0 0 / 26%)",
    ],
    thumb: [
      "0 0 0 1px rgb(0 0 0 / 5%), 0 1px 2px rgb(0 0 0 / 6%)",
      "inset 0 1px 0 rgb(255 255 255 / 8%), 0 0 0 1px rgb(255 255 255 / 7%), 0 1px 2px rgb(0 0 0 / 26%)",
    ],
    /** An operated surface held down: the press sinks into it. */
    pressed: "inset 0 1px 2px rgb(0 0 0 / 10%)",
    /** A sheet attached to a screen edge (Drawer, expanded rail) throws its shadow sideways. */
    sheet: ["12px 0 40px rgb(0 0 0 / 12%)", "12px 0 40px rgb(0 0 0 / 50%)"],
    /** A slider knob resting on its track. */
    knob: ["0 1px 2px rgb(0 0 0 / 12%)", "0 1px 2px rgb(0 0 0 / 28%)"],
    /** A bar docked over scrolling content (the Assistant composer): a wide, faint drop. */
    dock: [
      "0 10px 15px -3px rgb(0 0 0 / 5%), 0 4px 6px -4px rgb(0 0 0 / 5%)",
      "0 10px 24px -6px rgb(0 0 0 / 45%)",
    ],
    /** Floating surfaces: a ring plus a deep, soft drop. */
    float: [
      "0 0 0 1px rgb(0 0 0 / 7%), 0 4px 10px -4px rgb(0 0 0 / 8%), 0 16px 36px -8px rgb(0 0 0 / 14%)",
      "0 0 0 1px rgb(255 255 255 / 9%), 0 4px 10px -4px rgb(0 0 0 / 40%), 0 16px 36px -8px rgb(0 0 0 / 60%)",
    ],
  },
  /**
   * instant answers a press, response a hover, settle a state change, draw a line
   * drawn across text; loop paces spinners and pulses, sweep a shimmer or wave.
   */
  motion: {
    instant: "40ms",
    response: "100ms",
    settle: "200ms",
    draw: "360ms",
    loop: "1.2s",
    sweep: "1.6s",
    ease: "cubic-bezier(0.4, 0, 0.2, 1)",
    /** Arrivals: a fast start that settles softly, for surfaces entering the screen. */
    enter: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  layout: {
    gridCompact: "160px",
    gridNormal: "240px",
    gridWide: "320px",
    containerNarrow: "480px",
    containerContent: "720px",
    containerWide: "1120px",
    containerPage: "1040px",
    /** The longest comfortable reading line for Prose. */
    measure: "70ch",
  },
  /** Glyphs drawn by mask, so the theme's ink colors them; selectChevron is a background image. */
  glyph: {
    chevron: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E")`,
    check: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")`,
    arrow: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h14'/%3E%3Cpath d='m12 5 7 7-7 7'/%3E%3C/svg%3E")`,
    cross: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M18 6 6 18'/%3E%3Cpath d='m6 6 12 12'/%3E%3C/svg%3E")`,
    selectChevron: [selectChevron("#636363"), selectChevron("#a3a3a3")],
  },
} as const;

/** Leaf values a theme supplies for a token tree of the same shape. */
export type TokenValues<T> = {
  readonly [K in keyof T]: T[K] extends string | readonly [string, string]
    ? string | readonly [string, string]
    : TokenValues<T[K]>;
};

/**
 * The value tree another concrete theme supplies for the same roles. Every theme file paints with
 * `uiTokens`, so a theme built from these values keeps every component rule and changes only the
 * values those roles carry.
 */
export type UiTokenValues = TokenValues<typeof standardUiTokenValues>;

/** Recursive partial patch over a token value tree; `[light, dark]` tuples replace atomically. */
export type UiTokenPatch<T = UiTokenValues> = {
  readonly [K in keyof T]?: T[K] extends string | readonly [string, string]
    ? string | readonly [string, string]
    : UiTokenPatch<T[K]>;
};

type PatchedTokenValues<B, P> = {
  readonly [K in keyof B]: K extends keyof P
    ? B[K] extends string | readonly [string, string]
      ? P[K] extends undefined
        ? B[K]
        : P[K]
      : P[K] extends undefined
        ? B[K]
        : PatchedTokenValues<B[K], P[K]>
    : B[K];
};

/**
 * Derives a fresh `UiTokenValues` tree from `base` with `patch` applied recursively. Plain objects
 * merge key-by-key while `[light, dark]` tuples and strings replace atomically, keeping a unique
 * root object per preset for `WeakMap` identity.
 */
/* @__NO_SIDE_EFFECTS__ */
export function patchUiTokenValues<const P extends UiTokenPatch>(
  base: typeof standardUiTokenValues,
  patch: P,
): PatchedTokenValues<typeof standardUiTokenValues, P> {
  function merge(
    target: Record<string, unknown>,
    overrides: Record<string, unknown>,
  ): Record<string, unknown> {
    const out: Record<string, unknown> = { ...target };
    for (const key of Object.keys(overrides)) {
      const value = overrides[key];
      if (value === undefined) continue;
      const existing = target[key];
      out[key] =
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        typeof existing === "object" &&
        existing !== null &&
        !Array.isArray(existing)
          ? merge(existing as Record<string, unknown>, value as Record<string, unknown>)
          : value;
    }
    return out;
  }
  return merge(
    base as unknown as Record<string, unknown>,
    patch as unknown as Record<string, unknown>,
  ) as unknown as PatchedTokenValues<typeof standardUiTokenValues, P>;
}

/**
 * The roles density moves, with their `compact` values. A theme's own value is the `comfortable`
 * branch; compact is Workcells' console scale: 13px body on a 20px line, 32px controls and 16px
 * panel and section spacing. Nothing else changes with density.
 */
export const standardCompactDensity = {
  type: { body: "13px", leading: "1.5384615385", line: { body: "20px" } },
  control: { regular: "32px" },
  space: { section: "16px", panel: "16px" },
} as const;

type DensityValues = { readonly [key: string]: string | DensityValues };

function densityTree(base: unknown, compact: DensityValues, path: string[] = []): TokenTree {
  const tree: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(compact)) {
    const at = [...path, key];
    const current = tree[key];
    if (typeof value === "string") {
      if (typeof current !== "string")
        throw new Error(`Density needs a single value at ui.${at.join(".")}`);
      tree[key] = standardOptions.by.density({ comfortable: current, compact: value });
    } else {
      tree[key] = densityTree(current, value, at);
    }
  }
  return tree as TokenTree;
}

/**
 * Compiles a value tree into the `ui` roles and resolves density: the roles named by `compact`
 * (the standard set unless a theme passes its own) take the theme's value under `comfortable`
 * and the compact value under `compact`. Every theme builds its roles here, so they share one
 * token identity and one density axis.
 */
/* @__NO_SIDE_EFFECTS__ */
export function defineUiTokens<const T extends UiTokenValues>(
  values: T,
  compact: DensityValues = standardCompactDensity,
): TokenRefs<T> & TokenSet {
  return defineTokens("ui", densityTree(values, compact)) as unknown as TokenRefs<T> & TokenSet;
}

/** Responsive overrides for the heading and reading roles at one viewport band. */
export interface ResponsiveTypeStep {
  readonly hero?: string;
  readonly pageTitle?: string;
  readonly heading?: string;
  readonly title?: string;
  readonly readingSize?: string;
  readonly line?: {
    readonly hero?: string;
    readonly pageTitle?: string;
    readonly heading?: string;
    readonly title?: string;
    readonly reading?: string;
  };
}

/** Per-theme responsive type overrides for narrow (`<= 640px`) and medium (`641–1024px`) viewports. */
export interface ResponsiveTypeScale {
  /** Viewport <= 640px. */
  readonly narrow: ResponsiveTypeStep;
  /** Viewport 641px – 1024px. */
  readonly medium: ResponsiveTypeStep;
}

/** Default responsive heading and reading ramp shared by the standard-scaled themes. */
export const standardResponsiveType: ResponsiveTypeScale = {
  narrow: {
    pageTitle: "22px",
    heading: "18px",
    hero: "30px",
    readingSize: "15px",
    line: {
      pageTitle: "28px",
      heading: "24px",
      hero: "36px",
      reading: "24px",
    },
  },
  medium: {
    hero: "34px",
    pageTitle: "24px",
    line: {
      hero: "40px",
      pageTitle: "32px",
    },
  },
};

const presetValues = new WeakMap<TokenSet, UiTokenValues>();
const presetResponsiveTypes = new WeakMap<TokenSet, ResponsiveTypeScale>();
const presetValueResponsiveTypes = new WeakMap<UiTokenValues, ResponsiveTypeScale>();
const presetDecorationStyles = new WeakMap<TokenSet, CSSFragment>();

// Keep the base values with the built-in token set so composition only needs the token
// instances a consumer imports.
export function definePresetUiTokens<const T extends UiTokenValues>(
  values: T,
  responsive?: ResponsiveTypeScale,
) {
  const ui = defineUiTokens(values);
  presetValues.set(ui, values);
  if (responsive) {
    presetResponsiveTypes.set(ui, responsive);
    presetValueResponsiveTypes.set(values, responsive);
  }
  return ui;
}

export function getPresetUiTokenValues(ui: TokenSet): UiTokenValues | undefined {
  return presetValues.get(ui);
}

export function setPresetResponsiveType(ui: TokenSet, responsive: ResponsiveTypeScale): void {
  presetResponsiveTypes.set(ui, responsive);
}

export function getPresetResponsiveType(ui: TokenSet): ResponsiveTypeScale | undefined {
  return presetResponsiveTypes.get(ui);
}

export function getPresetResponsiveTypeForValues(
  values: UiTokenValues,
): ResponsiveTypeScale | undefined {
  return presetValueResponsiveTypes.get(values);
}

export function setPresetDecorationStyles(ui: TokenSet, styles: CSSFragment): void {
  presetDecorationStyles.set(ui, styles);
}

export function getPresetDecorationStyles(ui: TokenSet): CSSFragment | undefined {
  return presetDecorationStyles.get(ui);
}

export const uiTokens = /* @__PURE__ */ definePresetUiTokens(
  standardUiTokenValues,
  standardResponsiveType,
);

/** Optional brand ink; absence uses the surrounding currentColor. */
export const logoTokens = { ink: /* @__PURE__ */ tokenRef("meowland", "logo", "ink") } as const;
