import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Spinner } from "../../components/spinner";
const spinnerPartRefs = parts<typeof Spinner>("spinner");
export const spinnerStyles = css`
  ${spinnerPartRefs.root} {
    display: inline-flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-width: 0;
    max-width: 100%;
    color: ${uiTokens.ink.secondary};
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${spinnerPartRefs.icon} {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    line-height: 0;
    animation: ui-spinner-turn ${uiTokens.motion.loop} linear infinite;
  }
  ${spinnerPartRefs.label} {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  ${spinnerPartRefs.label}:empty {
    display: none;
  }
  @keyframes ui-spinner-turn {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${spinnerPartRefs.icon} {
      animation: none;
    }
  }
`;
