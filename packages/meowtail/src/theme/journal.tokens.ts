import { journalPaletteOverrides } from "./palettes";
import {
  definePresetUiTokens,
  patchUiTokenValues,
  standardUiTokenValues,
  type ResponsiveTypeScale,
} from "./tokens";

const serif =
  '"Newsreader Variable", Newsreader, "Iowan Old Style", Charter, Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif';
const sans =
  '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif';
const mono =
  '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, "PingFang SC", monospace';

export const journalUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...journalPaletteOverrides,
  control: {
    thumb: ["#fffefb", "#3a3631"],
    knob: ["#fffefb", "#c9c2b7"],
  },
  type: {
    sans,
    display: serif,
    reading: serif,
    mono,
    readingSize: "17px",
    title: "20px",
    heading: "24px",
    pageTitle: "36px",
    hero: "48px",
    line: {
      reading: "28px",
      title: "28px",
      heading: "30px",
      pageTitle: "42px",
      hero: "54px",
    },
    weight: {
      display: "500",
    },
    trackingTight: "-0.015em",
    trackingCaps: "0.08em",
    quoteStyle: "italic",
  },
  space: {
    section: "24px",
    prose: "20px",
    insetBlock: "16px",
    insetInline: "20px",
    pageBlock: "44px",
    pageInline: "32px",
    pageBlockCompact: "28px",
    pageInlineCompact: "20px",
  },
  radius: {
    xs: "3px",
    sm: "4px",
    md: "4px",
    lg: "6px",
    xl: "8px",
    xxl: "10px",
  },
  shadow: {
    field: ["0 1px 1px rgb(40 30 20 / 3%)", "none"],
    action: [
      "0 1px 1px rgb(40 30 20 / 4%)",
      "inset 0 1px 0 rgb(255 245 230 / 5%), 0 1px 2px rgb(0 0 0 / 22%)",
    ],
    filled: [
      "inset 0 1px 0 rgb(255 255 255 / 12%), 0 1px 2px rgb(40 30 20 / 8%)",
      "inset 0 1px 0 rgb(255 245 230 / 14%), 0 1px 2px rgb(0 0 0 / 24%)",
    ],
    thumb: [
      "0 0 0 1px rgb(40 30 20 / 7%), 0 1px 2px rgb(40 30 20 / 6%)",
      "inset 0 1px 0 rgb(255 245 230 / 8%), 0 0 0 1px rgb(255 245 230 / 8%), 0 1px 2px rgb(0 0 0 / 24%)",
    ],
    pressed: "inset 0 1px 2px rgb(40 30 20 / 10%)",
    sheet: ["12px 0 40px -12px rgb(40 30 20 / 22%)", "12px 0 40px rgb(0 0 0 / 55%)"],
    knob: ["0 1px 2px rgb(40 30 20 / 12%)", "0 1px 2px rgb(0 0 0 / 28%)"],
    dock: ["0 6px 18px -10px rgb(40 30 20 / 22%)", "0 6px 18px -10px rgb(0 0 0 / 70%)"],
    float: [
      "0 0 0 1px rgb(40 30 20 / 4%), 0 24px 60px -24px rgb(40 30 20 / 32%)",
      "0 0 0 1px rgb(255 255 255 / 3%), 0 24px 60px -24px rgb(0 0 0 / 80%)",
    ],
  },
  motion: {
    ease: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  },
  layout: {
    containerContent: "680px",
    containerPage: "1180px",
    measure: "680px",
  },
});

/** Responsive editorial heading and reading scale for Journal across viewport bands. */
export const journalResponsiveType: ResponsiveTypeScale = {
  narrow: {
    hero: "32px",
    pageTitle: "24px",
    heading: "20px",
    title: "17px",
    readingSize: "16px",
    line: {
      hero: "38px",
      pageTitle: "30px",
      heading: "26px",
      title: "24px",
      reading: "26px",
    },
  },
  medium: {
    hero: "40px",
    pageTitle: "30px",
    heading: "24px",
    title: "20px",
    readingSize: "17px",
    line: {
      hero: "46px",
      pageTitle: "36px",
      heading: "30px",
      title: "28px",
      reading: "28px",
    },
  },
};

/** The Journal values under the shared `ui` names, so every standard theme rule paints with them. */
export const journalUiTokens = /* @__PURE__ */ definePresetUiTokens(
  journalUiTokenValues,
  journalResponsiveType,
);

/**
 * A web font a theme names in its type stacks, as a Fontsource variable package: `family` is the
 * name the stack uses, `package` the npm package that carries its weight-axis files, and `styles`
 * the files to load (`italic` loads `wght-italic.css`). Meowtail ships no font files; a host that
 * wants the faces installs the packages and loads them (Meowpress takes the list as `fonts`).
 */
export interface ThemeFont {
  readonly family: string;
  readonly package: string;
  readonly styles: readonly ("normal" | "italic")[];
}

/** The web fonts Journal names. Newsreader loads its italic for Journal's italic quotations. */
export const journalFonts = [
  {
    family: "Newsreader Variable",
    package: "@fontsource-variable/newsreader",
    styles: ["normal", "italic"],
  },
  { family: "Inter Variable", package: "@fontsource-variable/inter", styles: ["normal"] },
  {
    family: "JetBrains Mono Variable",
    package: "@fontsource-variable/jetbrains-mono",
    styles: ["normal"],
  },
] as const satisfies readonly ThemeFont[];
