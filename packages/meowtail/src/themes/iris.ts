import type { MeowtailPreset } from "../theme/preset";
import { irisFonts, irisUiTokenValues, irisUiTokens } from "../theme/iris.tokens";

/**
 * Iris, a dense workbench for supervising agents: cool neutral surfaces, one iris accent, pill
 * controls and Geist, Inter and Geist Mono type. It opens at compact density.
 */
export const irisPreset: MeowtailPreset = {
  ui: irisUiTokens,
  defaults: { scheme: "auto", density: "compact" },
};

export { irisFonts, irisUiTokenValues, irisUiTokens };
export type { MeowtailPreset };
