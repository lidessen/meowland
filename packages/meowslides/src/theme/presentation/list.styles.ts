import { css, parts } from "meowcss/meowjsx";
import type { PresentationList } from "../../presentation/list";
import { presentationTokens as tokens } from "./presentation.tokens";

const { root, item } = parts<typeof PresentationList>("presentation-list");

export const presentationListStyles = css`
  ${root} {
    box-sizing: border-box;
    min-width: 0;
    margin: 0;
    padding-inline-start: 1.35em;
    /* Markers belong to the list, not to the browser's defaults the theme's preflight resets. */
    list-style: disc outside;
    color: inherit;
    font-size: ${tokens.fontBody};
    line-height: ${tokens.lineHeight};
    overflow-wrap: anywhere;
  }
  ${root}:is(ol) {
    list-style-type: decimal;
  }
  ${item} {
    padding-inline-start: 0.15em;
  }
  ${item} + ${item} {
    margin-block-start: ${tokens.spaceGroup};
  }
  ${item} ${root} {
    margin-block-start: ${tokens.spaceGroup};
    font-size: inherit;
  }
`;
