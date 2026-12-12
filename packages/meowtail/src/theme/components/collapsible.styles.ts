import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Collapsible } from "../../components/collapsible";
import { ui } from "../utilities";
const collapsiblePartRefs = parts<typeof Collapsible>("collapsible");
export const collapsibleStyles = css`
  ${collapsiblePartRefs.root} {
    min-width: 0;
    color: ${uiTokens.ink.primary};
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.label};
  }

  ${collapsiblePartRefs.summary} {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 24px;
    line-height: ${uiTokens.type.line.reading};
    box-sizing: border-box;
    padding: 0;
    border-radius: ${uiTokens.radius.lg};
    color: ${uiTokens.ink.tertiary};
    cursor: pointer;
    list-style: none;
    overflow-wrap: anywhere;
    transition: color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }

  ${collapsiblePartRefs.summary}::-webkit-details-marker {
    display: none;
  }
  ${collapsiblePartRefs.summary}::marker {
    content: "";
  }
  @media (hover: hover) {
    ${collapsiblePartRefs.summary}:hover {
      color: ${uiTokens.ink.secondary};
    }
  }
  ${collapsiblePartRefs.summary}:focus-visible {
    ${ui.focus.ring}
  }

  ${collapsiblePartRefs.icon} {
    display: inline-flex;
    flex: 0 0 auto;
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
    align-items: center;
    justify-content: center;
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  ${collapsiblePartRefs.icon} > svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
  }
  ${collapsiblePartRefs.root}[open] > ${collapsiblePartRefs.summary} > ${collapsiblePartRefs.icon} {
    transform: rotate(90deg);
  }

  ${collapsiblePartRefs.content} {
    min-width: 0;
    padding-block: 4px;
    padding-inline-start: calc(${uiTokens.icon.size} + 6px);
    overflow-wrap: anywhere;
    line-height: ${uiTokens.type.leading};
  }

  @media (pointer: coarse) {
    ${collapsiblePartRefs.summary} {
      min-height: 44px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${collapsiblePartRefs.summary},
    ${collapsiblePartRefs.icon} {
      transition: none;
    }
  }
`;
