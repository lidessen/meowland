import { defineMeowtailTheme, standardOptions } from "meowtail/theme";
import { mdxSlideStyles } from "./mdx.styles";
import { presentationStyles } from "./presentation/presentation.styles";
import { presentationLayoutStyles } from "./presentation/layout.styles";
import { presentationTextStyles } from "./presentation/presentation-text.styles";
import { presentationListStyles } from "./presentation/list.styles";
import { presentationImageStyles } from "./presentation/image.styles";
import { presentationTokens } from "./presentation/presentation.tokens";

export { presentationTokens } from "./presentation/presentation.tokens";
/** The same options object every Meowtail theme uses, including local scheme inheritance. */
export const presentationOptions = standardOptions;
/**
 * The presentation's own fragments. `defineMeowtailTheme` places them after Meowtail's core rules
 * and before the utility catalog, so an explicit `className` still overrides them.
 */
export const presentationThemeStyles = [
  presentationStyles,
  presentationLayoutStyles,
  presentationTextStyles,
  presentationListStyles,
  presentationImageStyles,
  mdxSlideStyles,
] as const;

/** One complete theme: Meowtail's core with the presentation tokens and fragments added. */
export const presentationTheme = /* @__PURE__ */ defineMeowtailTheme({
  tokens: [presentationTokens],
  styles: presentationThemeStyles,
});
