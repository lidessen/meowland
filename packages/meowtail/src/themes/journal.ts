import type { MeowtailPreset } from "../theme/preset";
import { journalFonts, journalUiTokenValues, journalUiTokens } from "../theme/journal.tokens";

/** Journal, for blogs and long-form reading. */
export const journalPreset: MeowtailPreset = {
  ui: journalUiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};

export { journalFonts, journalUiTokenValues, journalUiTokens };
export type { MeowtailPreset };
