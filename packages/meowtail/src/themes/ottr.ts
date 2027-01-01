import type { MeowtailPreset } from "../theme/preset";
import { ottrUiTokenValues, ottrUiTokens } from "../theme/ottr.tokens";

/** Ottr, a compact workbench look with warm surfaces and mint interaction states. */
export const ottrPreset: MeowtailPreset = {
  ui: ottrUiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

export { ottrUiTokenValues, ottrUiTokens };
export type { MeowtailPreset };
