import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";
import type { CommandTrigger } from "../../components/command-trigger";
const trigger = parts<typeof CommandTrigger>("command-trigger");

export const commandTriggerStyles = css`
  /* Shaped like a field so it reads as "type here", while it is a button that opens the command
     surface. The prompt takes the free width; the shortcut sits at the end. */
  ${trigger.root} {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    width: 100%;
    min-width: 0;
    min-height: ${uiTokens.control.regular};
    padding: 0 ${uiTokens.control.inset} 0 ${uiTokens.control.fieldInset};
    border: 1px solid ${uiTokens.line.control};
    border-radius: ${uiTokens.radius.field};
    background: ${uiTokens.surface.field};
    box-shadow: ${uiTokens.shadow.field};
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    text-align: start;
    cursor: pointer;
  }
  ${trigger.root}:focus-visible {
    ${ui.focus.ring}
  }
  ${trigger.root}:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
  @media (hover: hover) {
    ${trigger.root}:hover:not(:disabled) {
      border-color: ${uiTokens.line.controlHover};
      color: ${uiTokens.ink.secondary};
    }
  }
  ${trigger.icon} {
    display: inline-flex;
    flex: none;
  }
  ${trigger.label} {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${trigger.shortcut} {
    display: inline-flex;
    flex: none;
  }
  @media (pointer: coarse) {
    ${trigger.root} {
      min-height: ${uiTokens.control.large};
    }
  }
`;
