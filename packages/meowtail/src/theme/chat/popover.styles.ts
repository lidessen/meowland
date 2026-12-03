import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { PromptInput } from "../../chat/prompt-input";
const composer = parts<typeof PromptInput>("prompt-input");

/** The composer's suggestion list floats on the same overlay surface as a popover. */
export const chatPopoverStyles = css`
  ${composer.suggestions} {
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
  ${composer.suggestions}[data-side="top"] {
    transform-origin: bottom center;
  }
  ${composer.suggestions}:popover-open {
    animation: ui-popover-enter ${uiTokens.motion.settle} ${uiTokens.motion.enter};
  }
  @media (prefers-reduced-motion: reduce) {
    ${composer.suggestions}:popover-open {
      animation: none;
    }
  }
`;
