import { interStack } from "./preset-fonts";
import { pinePaletteOverrides } from "./palettes";
import type { ThemeFont } from "./journal.tokens";
import { definePresetUiTokens, patchUiTokenValues, standardUiTokenValues } from "./tokens";

const mono = '"IBM Plex Mono", ui-monospace, "SF Mono", Consolas, Menlo, monospace';
const depth = ["0 14px 36px rgb(20 33 26 / 5%)", "0 16px 36px rgb(6 9 13 / 25%)"] as const;

export const pineUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...pinePaletteOverrides,
  control: {
    thumb: ["#ffffff", "#343e4a"],
    knob: ["#ffffff", "#e1efe6"],
  },
  type: {
    sans: interStack,
    display: interStack,
    reading: interStack,
    mono,
    trackingTight: "-0.025em",
  },
  radius: {
    lg: "8px",
    xxl: "18px",
  },
  shadow: {
    action: ["none", "none"],
    filled: ["none", "none"],
    dock: depth,
    float: depth,
  },
});

export const pineUiTokens = /* @__PURE__ */ definePresetUiTokens(pineUiTokenValues);

/** Optional web face. The mono stack prefers IBM Plex Mono when the host supplies it. */
export const pineFonts = [
  { family: "Inter Variable", package: "@fontsource-variable/inter", styles: ["normal"] },
] as const satisfies readonly ThemeFont[];
