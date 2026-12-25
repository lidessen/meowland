import { ottrPaletteOverrides } from "./palettes";
import {
  definePresetUiTokens,
  patchUiTokenValues,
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

export const ottrUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...ottrPaletteOverrides,
  control: {
    regular: "32px",
    fieldInset: "10px",
    thumb: ["#ffffff", "#4a4741"],
    knob: ["#ffffff", "#e8e6dc"],
  },
  type: {
    sans,
    display: sans,
    reading: sans,
    mono,
    label: "12px",
    body: "13px",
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
