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
const line = ["#999999", "#777777"] as const;

/** Wireframe controls keep the standard measurements and use contrast for emphasis. */
export const baseUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standard, {
  surface: { canvas: standard.surface.reading },
  canvas: { selection: standard.action.soft },
  marker: { blue: tint, ochre: standard.surface.fill, coral: line },
  inverse: { action: "#ffffff" },
  terminal: { reference: muted },
  line: { control: line, controlHover: muted, edge: line, divider: ["#cccccc", "#444444"] },
  state: { focus: ink, focusRing: standard.line.controlHover },
  action: { danger: ink },
  accent: {
    base: ink,
    soft: standard.action.soft,
    selected: ["#dddddd", "#484848"],
    ink,
    line,
    halo: tint,
  },
  status: {
    info: ink,
    success: muted,
    warning: muted,
    danger: ink,
    infoSoft: tint,
    successSoft: tint,
    warningSoft: tint,
    dangerSoft: tint,
  },
  radius: { xs: "0px", sm: "1px", md: "2px", lg: "2px", xl: "2px", xxl: "2px", full: "2px" },
  shadow: {
    raised: "none",
    field: "none",
    action: "none",
    filled: "none",
    thumb: "none",
    pressed: "none",
    sheet: "none",
    knob: "none",
    dock: "none",
    float: "none",
  },
});
function createBaseTokens() {
  const ui = definePresetUiTokens(baseUiTokenValues);
  // Keep mobile surfaces and optional chat controls on the same wireframe scale.
  setPresetDecorationStyles(
    ui,
    css`
      :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
        --ui-radius-dialog: 2px;
        --ui-radius-panel: 2px;
        --chat-bubble-radius: 2px;
        --chat-composer-radius: 2px;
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
  defaults: { scheme: "auto", density: "comfortable" },
};
export type { MeowtailPreset };
