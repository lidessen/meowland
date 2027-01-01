import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";
import { promptInputOptions } from "../../chat/prompt-input.options";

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
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${chatTokens.composerRadius};
    background: ${uiTokens.surface.fill};
    transition: border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${composerPanelPartRefs.surface}[data-slot] > ${promptInputPartRefs.root} > ${promptInputPartRefs.surface}:focus-within {
    border-color: ${uiTokens.line.control};
  }
  ${composerPanelPartRefs.surface}[data-slot] > ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface} {
    padding: 6px 8px 6px 12px;
  }
  @container prompt-input (max-width: 480px) {
    ${composerPanelPartRefs.surface}[data-slot] > ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) {
      padding: 10px 10px 8px 12px;
    }
  }
  ${composerPanelPartRefs.meta} {
    min-width: 0;
    padding: 2px 8px 0;
  }
  ${composerPanelPartRefs.surface} ${promptInputPartRefs.submit} {
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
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
    @container prompt-input (max-width: 480px) {
      ${composerPanelPartRefs.surface}[data-slot] ${promptInputPartRefs.root}[data-slot][${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) ${promptInputPartRefs.input} {
        min-height: 36px;
      }
      ${composerPanelPartRefs.surface}[data-slot] ${promptInputPartRefs.root}[data-slot][${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) ${promptInputPartRefs.submit} {
        min-width: 36px;
        min-height: 36px;
      }
    }
  }
`;
