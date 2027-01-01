import type { MeowtailPreset } from "../theme/preset";
import { doodleFonts, doodleUiTokenValues, doodleUiTokens } from "../theme/doodle.tokens";

/** Doodle, an editorial paper-and-ink treatment of the same structure. */
export const doodlePreset: MeowtailPreset = {
  ui: doodleUiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

export { doodleFonts, doodleUiTokenValues, doodleUiTokens };
export type { MeowtailPreset };
