import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Tooltip } from "../../components/tooltip";
const tooltipPartRefs = parts<typeof Tooltip>("tooltip");
export const tooltipStyles = css`
  ${tooltipPartRefs.root} {
    display: inline-block;
    max-width: 100%;
  }
  ${tooltipPartRefs.content} {
    padding: 4px 8px;
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: ${uiTokens.inverse.surface};
    color: ${uiTokens.inverse.ink};
    box-shadow: none;
    backdrop-filter: none;
    font: ${uiTokens.type.label} / ${uiTokens.type.line.label} ${uiTokens.type.sans};
    width: max-content;
    /* Override the popup engine's inline max-width so long hints stay capped at 30ch. */
    max-inline-size: min(30ch, var(--available-width, calc(100vw - 16px))) !important;
    overflow-wrap: anywhere;
  }
  @media (forced-colors: active) {
    ${tooltipPartRefs.content} {
      border: 1px solid CanvasText;
    }
  }
`;
