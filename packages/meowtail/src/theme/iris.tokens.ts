import type { ThemeFont } from "./journal.tokens";
import { definePresetUiTokens, standardUiTokenValues, type UiTokenValues } from "./tokens";

const sans =
  '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
const display =
  '"Geist Variable", Geist, "Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
const mono =
  '"Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "PingFang SC", "Microsoft YaHei", monospace';
/** Floating chrome carries the theme's one shadow: a hairline ring and a soft drop. */
const floating = [
  "0 0 0 1px rgb(23 23 26 / 7%), 0 8px 24px rgb(23 23 26 / 8%), 0 1px 2px rgb(23 23 26 / 6%)",
  "0 0 0 1px rgb(255 255 255 / 9%), 0 10px 30px rgb(0 0 0 / 50%)",
] as const;

function selectChevron(ink: string): string {
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23${ink}' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
}

/**
 * Iris is a dense workbench for supervising agents: cool neutral surfaces, one iris accent for
 * selection, progress and what needs you, status in green, amber and red, hairlines instead of
 * shadows, and pill controls. Geist sets titles, Inter sets text and Geist Mono sets ids and logs.
 * The dark values are tuned on their own, not inverted. The theme opens at compact density; a host
 * can select `comfortable` for the standard scale.
 */
export const irisUiTokenValues = {
  ...standardUiTokenValues,
  surface: {
    canvas: ["#f4f4f6", "#0b0b0d"],
    // The inset content panel is raised, so the transcript reads on the same rung as the panel.
    reading: ["#ffffff", "#141417"],
    raised: ["#ffffff", "#141417"],
    overlay: ["#ffffff", "#1b1b1f"],
    fill: ["#f4f4f6", "#1b1b1f"],
    field: ["#ffffff", "#101013"],
    tint: ["rgb(23 23 26 / 5%)", "rgb(237 237 240 / 8%)"],
    knockout: ["#ffffff", "#141417"],
    scrim: ["rgb(23 23 26 / 28%)", "rgb(0 0 0 / 56%)"],
    glass: ["rgb(255 255 255 / 72%)", "rgb(20 20 23 / 72%)"],
  },
  inverse: {
    surface: ["#17171a", "#34343b"],
    ink: "#ffffff",
    action: "#b9baff",
  },
  line: {
    ...standardUiTokenValues.line,
    edge: ["#e6e6ea", "#26262c"],
    divider: ["#f0f0f2", "#1f1f24"],
    control: ["#dcdce2", "#34343b"],
    controlHover: ["#a8a8b3", "#5c5c66"],
  },
  ink: {
    primary: ["#17171a", "#ededf0"],
    secondary: ["#55555e", "#a4a4ad"],
    tertiary: ["#6b6b76", "#8a8a95"],
    chip: ["#55555e", "#c9c9d1"],
    reading: ["#17171a", "#ededf0"],
  },
  state: {
    hover: ["rgb(23 23 26 / 4.5%)", "rgb(237 237 240 / 7%)"],
    active: ["rgb(23 23 26 / 8%)", "rgb(237 237 240 / 12%)"],
    focus: ["#5b5bd6", "#8e8ff7"],
    focusRing: ["rgb(91 91 214 / 24%)", "rgb(142 143 247 / 30%)"],
  },
  action: {
    primary: ["#17171a", "#ededf0"],
    primaryHover: ["#34343b", "#ffffff"],
    onPrimary: ["#ffffff", "#111114"],
    soft: ["#ececef", "#222227"],
    danger: ["#bd3129", "#f0716a"],
    onDanger: ["#ffffff", "#111114"],
  },
  control: {
    ...standardUiTokenValues.control,
    thumb: ["#ffffff", "#2f2f36"],
    knob: ["#ffffff", "#a4a4ad"],
  },
  accent: {
    base: ["#5b5bd6", "#8e8ff7"],
    soft: ["#ededfc", "rgb(142 143 247 / 16%)"],
    selected: ["#e6e6fa", "rgb(142 143 247 / 22%)"],
    ink: ["#3e3eb8", "#b9baff"],
    line: ["rgb(91 91 214 / 30%)", "rgb(142 143 247 / 34%)"],
    halo: ["rgb(91 91 214 / 26%)", "rgb(142 143 247 / 30%)"],
  },
  status: {
    /* Light inks keep 4.5:1 on white, the canvas and their own 10% tint, so a caption-size chip
       stays legible; the amber leans orange so it never reads as brown. */
    info: ["#2a62c9", "#7aa7f5"],
    success: ["#147245", "#3dd68c"],
    warning: ["#a34e00", "#f0a43c"],
    danger: ["#bd3129", "#f0716a"],
    unknown: ["#a3a3ad", "#6c6c76"],
    infoSoft: ["rgb(42 98 201 / 10%)", "rgb(122 167 245 / 14%)"],
    successSoft: ["rgb(20 114 69 / 10%)", "rgb(61 214 140 / 14%)"],
    warningSoft: ["rgb(163 78 0 / 10%)", "rgb(240 164 60 / 14%)"],
    dangerSoft: ["rgb(189 49 41 / 10%)", "rgb(240 113 106 / 14%)"],
  },
  type: {
    ...standardUiTokenValues.type,
    sans,
    display,
    reading: sans,
    mono,
    trackingTight: "-0.015em",
  },
  radius: {
    ...standardUiTokenValues.radius,
    xxl: "18px",
    // Toggle controls and fields; rows, panel and cards follow E's 12, 16 and 14px.
    control: standardUiTokenValues.radius.full,
    controlSmall: standardUiTokenValues.radius.full,
    field: standardUiTokenValues.radius.full,
    row: "12px",
    panel: "16px",
  },
  shadow: {
    ...standardUiTokenValues.shadow,
    raised: ["none", "none"],
    field: ["none", "none"],
    action: ["0 1px 1px rgb(23 23 26 / 4%)", "none"],
    filled: ["none", "none"],
    dock: floating,
    float: floating,
  },
  glyph: {
    ...standardUiTokenValues.glyph,
    selectChevron: [selectChevron("55555e"), selectChevron("a4a4ad")],
  },
} as const satisfies UiTokenValues;

/** The Iris values under the shared `ui` token names. */
export const irisUiTokens = /* @__PURE__ */ definePresetUiTokens(irisUiTokenValues);

/** Optional web faces: Geist titles, Inter text and Geist Mono ids, commands and logs. */
export const irisFonts = [
  { family: "Geist Variable", package: "@fontsource-variable/geist", styles: ["normal"] },
  { family: "Inter Variable", package: "@fontsource-variable/inter", styles: ["normal"] },
  {
    family: "Geist Mono Variable",
    package: "@fontsource-variable/geist-mono",
    styles: ["normal"],
  },
] as const satisfies readonly ThemeFont[];
