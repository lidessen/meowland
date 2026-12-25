import { interStack } from "./preset-fonts";
import { irisPaletteOverrides } from "./palettes";
import type { ThemeFont } from "./journal.tokens";
import { definePresetUiTokens, patchUiTokenValues, standardUiTokenValues } from "./tokens";

const display = `"Geist Variable", Geist, ${interStack}`;
const mono =
  '"Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "PingFang SC", "Microsoft YaHei", monospace';
/** Floating chrome carries the theme's one shadow: a hairline ring and a soft drop. */
const floating = [
  "0 0 0 1px rgb(23 23 26 / 7%), 0 8px 24px rgb(23 23 26 / 8%), 0 1px 2px rgb(23 23 26 / 6%)",
  "0 0 0 1px rgb(255 255 255 / 9%), 0 10px 30px rgb(0 0 0 / 50%)",
] as const;

export const irisUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...irisPaletteOverrides,
  control: {
    thumb: ["#ffffff", "#2f2f36"],
    knob: ["#ffffff", "#a4a4ad"],
  },
  type: {
    sans: interStack,
    display,
    reading: interStack,
    mono,
    trackingTight: "-0.015em",
  },
  radius: {
    xxl: "18px",
    // Toggle controls and fields; rows, panel and cards follow E's 12, 16 and 14px.
    control: standardUiTokenValues.radius.full,
    controlSmall: standardUiTokenValues.radius.full,
    field: standardUiTokenValues.radius.full,
    row: "12px",
    panel: "16px",
  },
  shadow: {
    raised: ["none", "none"],
    field: ["none", "none"],
    action: ["0 1px 1px rgb(23 23 26 / 4%)", "none"],
    filled: ["none", "none"],
    dock: floating,
    float: floating,
  },
});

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
