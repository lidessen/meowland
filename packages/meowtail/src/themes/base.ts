import { css, defineTokens } from "meowcss";
import { baseCode, baseChart } from "../theme/shared/base-content";
import type { MeowtailPreset } from "../theme/preset";
import {
  definePresetUiTokens,
  patchUiTokenValues,
  setPresetDecorationStyles,
  standardUiTokenValues as standard,
} from "../theme/tokens";

const ink = standard.ink.primary;
const muted = standard.ink.secondary;
const tint = standard.state.active;
const canvas = ["#ffffff", "#141414"] as const;
const fill = ["#f5f5f5", "#262626"] as const;
const edge = ["#e5e5e5", "#2e2e2e"] as const;
const controlLine = ["#8e8e8e", "#6e6e6e"] as const;
const highContrast = ["#000000", "#ffffff"] as const;
const danger = ["#dc2626", "#f87171"] as const;
const dangerSoft = ["rgb(220 38 38 / 6%)", "rgb(248 113 113 / 12%)"] as const;
const floatShadow = [
  "0 1px 2px rgb(0 0 0 / 6%), 0 8px 24px -8px rgb(0 0 0 / 16%)",
  "0 1px 2px rgb(0 0 0 / 40%), 0 8px 24px -8px rgb(0 0 0 / 64%)",
] as const;

/** Architectural wireframe controls: pure neutral contrast, sharp edges, restrained red for danger. */
export const baseUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standard, {
  surface: { canvas, reading: canvas, fill },
  canvas: { selection: standard.action.soft },
  marker: { blue: tint, ochre: fill, coral: controlLine },
  inverse: { action: "#ffffff" },
  terminal: { reference: muted },
  line: { control: controlLine, controlHover: highContrast, edge, divider: edge },
  state: { focus: highContrast, focusRing: standard.line.controlHover },
  action: { danger },
  accent: {
    base: ink,
    soft: standard.action.soft,
    selected: ["#dddddd", "#484848"],
    ink,
    line: controlLine,
    halo: tint,
  },
  status: {
    info: ink,
    success: muted,
    warning: muted,
    danger,
    infoSoft: tint,
    successSoft: tint,
    warningSoft: tint,
    dangerSoft,
  },
  radius: { xs: "0px", sm: "0px", md: "0px", lg: "0px", xl: "0px", xxl: "0px", full: "0px" },
  shadow: {
    raised: "none",
    field: "none",
    action: "none",
    filled: "none",
    thumb: "none",
    pressed: "none",
    sheet: floatShadow,
    knob: "none",
    dock: "none",
    float: floatShadow,
  },
});
function createBaseTokens() {
  const ui = definePresetUiTokens(baseUiTokenValues);
  // Keep mobile surfaces and optional chat controls on the same sharp wireframe scale.
  setPresetDecorationStyles(
    ui,
    css`
      :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
        --ui-radius-dialog: 0px;
        --ui-radius-panel: 0px;
        --chat-bubble-radius: 0px;
        --chat-composer-radius: 0px;
      }
      :where([data-slot="avatar"]) {
        border-radius: 50%;
        corner-shape: round;
      }
    `,
  );
  return ui;
}
export const baseUiTokens = /* @__PURE__ */ createBaseTokens();
export const basePreset: MeowtailPreset = {
  ui: baseUiTokens,
  contentTokens: [
    /* @__PURE__ */ defineTokens("code-highlight", baseCode),
    /* @__PURE__ */ defineTokens("chart", baseChart),
  ],
  defaults: { scheme: "auto", density: "compact" },
};
export type { MeowtailPreset };
