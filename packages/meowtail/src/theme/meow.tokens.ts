import { meowPaletteOverrides } from "./palettes";
import { definePresetUiTokens, patchUiTokenValues, standardUiTokenValues } from "./tokens";

export const meowUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standardUiTokenValues, {
  ...meowPaletteOverrides,
  control: {
    thumb: ["#ffffff", "#333333"],
    knob: ["#ffffff", "#a8a8a8"],
  },
});

/** The Meow values under the shared `ui` names, so every standard theme rule paints with them. */
export const meowUiTokens = /* @__PURE__ */ definePresetUiTokens(meowUiTokenValues);
