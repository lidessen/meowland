import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { RadioGroup } from "../../components/radio-group";
import { ui } from "../utilities";
const radioGroupPartRefs = parts<typeof RadioGroup>("radio-group");
export const radioGroupStyles = css`
  ${radioGroupPartRefs.root} {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${radioGroupPartRefs.label} {
    margin-bottom: ${uiTokens.space.group};
    padding: 0;
    font-weight: ${uiTokens.type.weight.medium};
  }
  :where(${radioGroupPartRefs.label}[data-hidden="true"]) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${radioGroupPartRefs.root} {
    display: grid;
    gap: 1px;
  }
  ${radioGroupPartRefs.item} {
    display: flex;
    align-items: flex-start;
    gap: ${uiTokens.space.group};
    min-width: 0;
    box-sizing: border-box;
    min-height: 40px;
    padding: 8px 12px 8px 8px;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.row};
    cursor: pointer;
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  :where(${radioGroupPartRefs.item}:hover:not([data-readonly], :has(input:disabled))) {
    background: ${uiTokens.state.hover};
  }
  :where(${radioGroupPartRefs.item}[data-readonly]) {
    cursor: default;
  }
  /* The chosen option is the current selection, so it takes the accent. */
  :where(${radioGroupPartRefs.item}:has(input:checked)) {
    border-color: ${uiTokens.accent.line};
    background: ${uiTokens.accent.selected};
  }
  :where(${radioGroupPartRefs.item}:has(input:focus-visible)) {
    ${ui.focus.ring}
  }
  :where(${radioGroupPartRefs.item}:has(input:disabled)) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  ${radioGroupPartRefs.item} > input:disabled {
    opacity: 0.5;
  }
  ${radioGroupPartRefs.item} > input {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin: 4px 0 0;
    accent-color: ${uiTokens.ink.primary};
  }
  ${radioGroupPartRefs.itemContent} {
    display: grid;
    gap: 4px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  ${radioGroupPartRefs.itemLabel} {
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.reading};
  }
  ${radioGroupPartRefs.itemDescription} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.reading};
  }
`;
