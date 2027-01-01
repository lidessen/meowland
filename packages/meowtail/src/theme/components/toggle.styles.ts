import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";
import type { Toggle } from "../../components/toggle";
import { ui } from "../utilities";
const togglePartRefs = parts<typeof Toggle>("toggle");
export const toggleStyles = css`
  ${togglePartRefs.root} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    box-sizing: border-box;
    padding: 0 7px;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
    color: ${uiTokens.ink.secondary};
    background: ${uiTokens.surface.fill};
    white-space: nowrap;
  }
  :where([role="toolbar"]) ${togglePartRefs.root}[aria-pressed] {
    min-height: ${uiTokens.control.small};
  }
  ${togglePartRefs.root}[aria-pressed] {
    border-color: ${uiTokens.line.control};
    cursor: pointer;
  }
  ${togglePartRefs.root}[data-pressed] {
    color: ${uiTokens.accent.ink};
    background: ${uiTokens.accent.selected};
    border-color: ${uiTokens.accent.line};
  }
  ${togglePartRefs.root}[aria-pressed]:not(:disabled, [aria-disabled="true"], [data-disabled]) {
    @media (hover: hover) {
      &:hover {
        background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
      }
    }
    &:active {
      background-image: linear-gradient(${uiTokens.state.active}, ${uiTokens.state.active});
    }
  }
  ${togglePartRefs.root}[aria-pressed]:focus-visible {
    ${ui.focus.ring}
  }
  ${togglePartRefs.root}[aria-pressed]:is(:disabled, [aria-disabled="true"], [data-disabled]) {
    opacity: 0.4;
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    ${togglePartRefs.root}[aria-pressed] {
      min-width: ${uiTokens.control.large};
      min-height: ${uiTokens.control.large};
      justify-content: center;
    }
  }
`;
