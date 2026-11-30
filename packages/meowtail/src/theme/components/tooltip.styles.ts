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
    max-inline-size: min(30ch, calc(100vw - 16px));
    overflow-wrap: anywhere;
  }
`;
