import type { MeowtailPreset } from "../theme/preset";
import { pineFonts, pineUiTokenValues, pineUiTokens } from "../theme/pine.tokens";

/** Pine, a pine-green interface with a fixed-dark developer terminal. */
export const pinePreset: MeowtailPreset = {
  ui: pineUiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

export { pineFonts, pineUiTokenValues, pineUiTokens };
export type { MeowtailPreset };
