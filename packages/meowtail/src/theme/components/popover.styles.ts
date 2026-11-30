import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Menu } from "../../components/menu";
import type { Popover } from "../../components/popover";
import type { LegacyPopup } from "../../internal/legacy-popup";
const menuPartRefs = parts<typeof Menu>("menu");
const popoverPartRefs = parts<typeof Popover>("popover");
const legacy = parts<typeof LegacyPopup>("legacy-popup");
export const popoverStyles = css`
  :is(${popoverPartRefs.root}, ${legacy.root}) {
    min-width: 0;
  }
  :is(${popoverPartRefs.content}, ${legacy.panel}) {
    box-sizing: border-box;
    width: 300px;
    padding: 8px;
    border: 0;
    border-radius: ${uiTokens.radius.overlay};
    color: ${uiTokens.ink.primary};
    /* Solid, as in Grok and Mobbin: depth comes from the shadow, not translucency. */
    background: ${uiTokens.surface.overlay};
    box-shadow: ${uiTokens.shadow.float};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
    transform-origin: top center;
  }
  :is(${popoverPartRefs.content}, ${legacy.panel}):has(> ${menuPartRefs.root}) {
    width: max-content;
    min-width: 144px;
    max-width: min(360px, calc(100vw - 24px));
    padding: 6px;
  }
  :is(${popoverPartRefs.content}, ${legacy.panel})[data-side="top"] {
    transform-origin: bottom center;
  }
  ${popoverPartRefs.content}[data-presentation="sheet"] {
    border-radius: ${uiTokens.radius.overlay} ${uiTokens.radius.overlay} 0 0;
  }
  ${popoverPartRefs.content}[data-modal]::backdrop {
    background: ${uiTokens.surface.scrim};
  }
  ${popoverPartRefs.title} {
    margin: 0;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.body};
  }
  ${popoverPartRefs.description} {
    margin: 4px 0 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  ${popoverPartRefs.close} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: ${uiTokens.control.regular};
    padding: 0 14px;
    border: 0;
    border-radius: ${uiTokens.radius.control};
    background: transparent;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body}
      ${uiTokens.type.sans};
    cursor: pointer;
  }
  @media (hover: hover) {
    ${popoverPartRefs.close}:hover {
      background: ${uiTokens.state.hover};
    }
  }
  :is(${popoverPartRefs.content}, ${legacy.panel}):popover-open {
    animation: ui-popover-enter ${uiTokens.motion.settle} ${uiTokens.motion.enter};
  }
  @keyframes ui-popover-enter {
    from {
      opacity: 0;
      transform: translateY(3px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :is(${popoverPartRefs.content}, ${legacy.panel}):popover-open {
      animation: none;
    }
  }
`;
