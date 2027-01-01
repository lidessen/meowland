import type { MeowtailPreset } from "../theme/preset";
import { meowUiTokenValues, meowUiTokens } from "../theme/meow.tokens";

/** Meow, after the Meowland mark: black with one red accent. Only the colors differ. */
export const meowPreset: MeowtailPreset = {
  ui: meowUiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

export { meowUiTokenValues, meowUiTokens };
export type { MeowtailPreset };
