import type { TokenSet } from "meowcss";
import type { ThemeDecoration } from "./compose";
import { uiTokens, type UiTokenValues } from "./tokens";

/** The ui token values and the default selection a theme starts from. */
export interface MeowtailPreset {
  readonly ui: TokenSet;
  /** Optional replacement for the syntax and chart palettes in the full theme. */
  readonly contentTokens?: readonly TokenSet[];
  readonly values?: UiTokenValues;
  readonly decoration?: ThemeDecoration;
  readonly defaults: {
    readonly scheme: "light" | "dark" | "auto";
    readonly density: "comfortable" | "compact";
  };
}

/** The standard values: neutral surfaces, one blue accent, comfortable density. */
export const standardPreset: MeowtailPreset = {
  ui: uiTokens,
  defaults: { scheme: "auto", density: "comfortable" },
};
