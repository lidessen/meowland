import {
  definePresetUiTokens,
  patchUiTokenValues,
  selectChevron,
  standardResponsiveType,
  standardUiTokenValues,
  type ResponsiveTypeScale,
} from "./tokens";

const sans =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", "PingFang SC", "Segoe UI", system-ui, sans-serif';
const mono = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';
const softDepth = [
  "0 1px 2px rgb(20 20 19 / 4%), 0 8px 24px rgb(20 20 19 / 6%)",
  "0 1px 2px rgb(0 0 0 / 25%), 0 10px 30px rgb(0 0 0 / 35%)",
] as const;

/**
 * Ottr translates the Tasks prototype into shared roles: warm paper and charcoal, mint for
 * primary actions and selection, compact system type, soft corners, and hairline-separated planes.
 * Text uses stronger variants of the prototype colors where small labels need more contrast.
 */
export const ottrUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  surface: {
    canvas: ["#faf9f5", "#1f1e1d"],
    reading: ["#faf9f5", "#1f1e1d"],
    raised: ["#ffffff", "#262523"],
    overlay: ["#ffffff", "#2d2b29"],
    fill: ["#f0eee6", "#34322f"],
    field: ["#ffffff", "#191918"],
    tint: ["rgb(20 20 19 / 4.5%)", "rgb(255 245 230 / 4.5%)"],
    knockout: ["#ffffff", "#262523"],
    scrim: ["rgb(20 20 19 / 24%)", "rgb(0 0 0 / 56%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(38 37 35 / 72%)"],
  },
  inverse: {
    surface: ["#141413", "#34322f"],
    ink: "#faf9f5",
    action: "#8ad3bd",
  },
  line: {
    edge: ["#e3dfd3", "#3b3834"],
    divider: ["#ece9df", "#34322f"],
    control: ["#d4cfbf", "#514d47"],
    controlHover: ["#928b7b", "#8e887d"],
  },
  ink: {
    primary: ["#141413", "#e8e6dc"],
    secondary: ["#6b675f", "#b4aea2"],
    tertiary: ["#6b675f", "#a39e93"],
    chip: ["#5f5b52", "#c0baaf"],
    reading: ["#34322c", "#d1cdc1"],
  },
  state: {
    hover: ["rgb(20 20 19 / 4.5%)", "rgb(255 245 230 / 4.5%)"],
    active: ["rgb(20 20 19 / 8%)", "rgb(255 245 230 / 9%)"],
    focus: ["#2c7765", "#5bb99f"],
    focusRing: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 30%)"],
  },
  action: {
    primary: ["#2c7765", "#3f9c82"],
    primaryHover: ["#246654", "#5bb99f"],
    onPrimary: ["#ffffff", "#101b16"],
    soft: ["#f0eee6", "#34322f"],
    danger: ["#ad3b2b", "#e8705f"],
    onDanger: ["#fff8ee", "#211613"],
  },
  control: {
    regular: "32px",
    fieldInset: "10px",
    thumb: ["#ffffff", "#4a4741"],
    knob: ["#ffffff", "#e8e6dc"],
  },
  accent: {
    base: ["#2b705e", "#5bb99f"],
    soft: ["rgb(63 143 122 / 6%)", "rgb(91 185 159 / 7%)"],
    selected: ["rgb(63 143 122 / 13%)", "rgb(91 185 159 / 16%)"],
    ink: ["#246654", "#87d1bb"],
    line: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 28%)"],
    halo: ["rgb(63 143 122 / 25%)", "rgb(91 185 159 / 28%)"],
  },
  status: {
    info: ["#336592", "#81afd9"],
    success: ["#426b29", "#9abc7b"],
    warning: ["#84560f", "#e3b25f"],
    danger: ["#a8392a", "#f08d7e"],
    unknown: ["#938d82", "#928c81"],
    infoSoft: ["rgb(51 101 146 / 7%)", "rgb(129 175 217 / 12%)"],
    successSoft: ["rgb(66 107 41 / 7%)", "rgb(154 188 123 / 12%)"],
    warningSoft: ["rgb(132 86 15 / 7%)", "rgb(227 178 95 / 12%)"],
    dangerSoft: ["rgb(168 57 42 / 7%)", "rgb(240 141 126 / 12%)"],
  },
  type: {
    sans,
    display: sans,
    reading: sans,
    mono,
    label: "12px",
    body: "13px",
    readingSize: "14px",
    heading: "19px",
    pageTitle: "23px",
    line: {
      label: "18px",
      body: "20px",
      reading: "22px",
      heading: "26px",
      pageTitle: "30px",
    },
    weight: {
      display: "650",
    },
    leading: "1.5",
    trackingTight: "-0.02em",
  },
  space: {
    group: "6px",
    section: "18px",
    panel: "22px",
    insetBlock: "10px",
    insetInline: "12px",
    pageBlock: "24px",
    pageInline: "26px",
  },
  radius: {
    xs: "5px",
    sm: "7px",
    md: "8px",
    lg: "9px",
    xl: "11px",
    xxl: "14px",
  },
  shadow: {
    action: [
      "0 1px 2px rgb(20 20 19 / 3.5%)",
      "inset 0 1px 0 rgb(255 245 230 / 6%), 0 1px 2px rgb(0 0 0 / 22%)",
    ],
    filled: [
      "inset 0 1px 0 rgb(255 255 255 / 12%), 0 1px 2px rgb(20 20 19 / 9%)",
      "inset 0 1px 0 rgb(255 245 230 / 12%), 0 1px 2px rgb(0 0 0 / 24%)",
    ],
    float: softDepth,
    dock: softDepth,
  },
  motion: { response: "120ms" },
  glyph: {
    selectChevron: [selectChevron("#6b675f"), selectChevron("#b4aea2")],
  },
});

/** Responsive scale for Ottr: keeps desktop 23/30 pageTitle at medium with synchronized line height. */
const ottrResponsiveType: ResponsiveTypeScale = {
  narrow: standardResponsiveType.narrow,
  medium: {
    hero: "34px",
    pageTitle: "23px",
    line: {
      hero: "40px",
      pageTitle: "30px",
    },
  },
};

/** The Ottr values under the shared `ui` token names. */
export const ottrUiTokens = /* @__PURE__ */ definePresetUiTokens(
  ottrUiTokenValues,
  ottrResponsiveType,
);
