import { css, parts } from "meowcss/meowjsx";
import { chatTokens, uiTokens } from "../tokens";

import type { PromptInput } from "../../chat/prompt-input";
import type { ComposerPanel } from "../../chat/composer-panel";
const promptInputPartRefs = parts<typeof PromptInput>("prompt-input");
const composerPanelPartRefs = parts<typeof ComposerPanel>("composer-panel");
export const composerPanelStyles = css`
  ${composerPanelPartRefs.root} {
    display: grid;
    gap: ${uiTokens.space.group};
    width: 100%;
    min-width: 0;
    font-family: ${uiTokens.type.sans};
    color: ${uiTokens.ink.primary};
  }
  ${composerPanelPartRefs.surface} {
    min-width: 0;
  }
  ${composerPanelPartRefs.surface}[data-slot] > ${promptInputPartRefs.root} > ${promptInputPartRefs.surface} {
    min-width: 0;
    padding: 12px 14px 10px;
    border: 0;
    border-radius: ${chatTokens.composerRadius};
    background: ${uiTokens.surface.fill};
    box-shadow: 0 0 0 ${uiTokens.line.width} ${uiTokens.line.edge};
    transition: border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${composerPanelPartRefs.surface}[data-slot] > ${promptInputPartRefs.root} > ${promptInputPartRefs.surface}:focus-within {
    border-color: ${uiTokens.line.control};
  }
  ${composerPanelPartRefs.meta} {
    min-width: 0;
    padding: 2px 8px 0;
  }
  ${composerPanelPartRefs.surface} ${promptInputPartRefs.submit} {
    border-radius: 50%;
  }

  @media (pointer: coarse) {
    ${composerPanelPartRefs.surface}[data-slot] ${promptInputPartRefs.root}[data-slot] ${promptInputPartRefs.actions}[data-slot] button,
    ${composerPanelPartRefs.surface}[data-slot] ${promptInputPartRefs.root}[data-slot] ${promptInputPartRefs.submit} {
      min-width: 44px;
      min-height: 44px;
    }
    ${composerPanelPartRefs.surface}[data-slot] ${promptInputPartRefs.root}[data-slot] ${promptInputPartRefs.input} {
      min-height: 44px;
    }
  }
`;
