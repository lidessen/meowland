import { doodlePaletteOverrides } from "./palettes";
import { tokenRef } from "meowcss";
import type { ThemeFont } from "./journal.tokens";
import { definePresetUiTokens, patchUiTokenValues, standardUiTokenValues } from "./tokens";

const sans =
  '"Geist Variable", Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const inkLift = ["0 2px 0 #171715", "0 2px 0 #0a0a09"] as const;
const drawnEdge = [
  "0 0 0 1px #171715, 0 3px 0 1px #171715",
  "0 0 0 1px #655d53, 0 3px 0 1px #0a0a09",
] as const;

const pressedShadow = /* @__PURE__ */ String(tokenRef("ui", "shadow", "pressed"));

export const doodleUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...doodlePaletteOverrides,
  canvas: {
    wash: [
      "radial-gradient(ellipse 540px 430px at 0% 0%, #f1e5ca 0%, transparent 96%), radial-gradient(ellipse 500px 420px at 100% 60%, #dceef8 0%, transparent 96%)",
      "radial-gradient(ellipse 540px 430px at 0% 0%, #29231f 0%, transparent 96%), radial-gradient(ellipse 500px 420px at 100% 60%, #222934 0%, transparent 96%)",
    ],
    selection: ["#f6db87", "#745927"],
  },
  button: {
    filledStroke: "2px",
    outlineStroke: "2px",
    pressOffset: "2px",
    filledPressed: pressedShadow,
    outlinePressed: pressedShadow,
  },
  line: {
    ...doodlePaletteOverrides.line,
    raisedWidth: "2px",
  },
  control: {
    regular: "40px",
    thumb: ["#ffffff", "#514333"],
    knob: ["#ffffff", "#fbf3e5"],
  },
  type: {
    sans,
    display: sans,
    reading: sans,
    weight: { display: "700" },
    leading: "1.55",
    trackingTight: "-0.035em",
  },
  radius: {
    md: "10px",
    lg: "12px",
    xl: "16px",
    xxl: "20px",
  },
  shadow: {
    raised: inkLift,
    field: ["none", "none"],
    action: inkLift,
    filled: inkLift,
    pressed: "none",
    float: drawnEdge,
    dock: drawnEdge,
  },
  motion: { response: "150ms" },
});

export const doodleUiTokens = /* @__PURE__ */ definePresetUiTokens(doodleUiTokenValues);

/** Optional Geist web font; system and CJK faces come from the host. */
export const doodleFonts = [
  { family: "Geist Variable", package: "@fontsource-variable/geist", styles: ["normal"] },
] as const satisfies readonly ThemeFont[];
