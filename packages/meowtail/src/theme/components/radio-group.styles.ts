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
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    align-content: center;
    column-gap: ${uiTokens.space.group};
    min-width: 0;
    box-sizing: border-box;
    min-height: 40px;
    padding-block: 8px;
    padding-inline: 8px 12px;
    border: ${uiTokens.line.width} solid transparent;
    border-radius: ${uiTokens.radius.row};
    cursor: pointer;
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    :where(${radioGroupPartRefs.item}:hover:not([data-readonly], :has(input:disabled))) {
      background: ${uiTokens.state.hover};
    }
  }
  :where(${radioGroupPartRefs.item}:active:not([data-readonly], :has(input:disabled))) {
    background: ${uiTokens.state.active};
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
    position: relative;
    z-index: 1;
    ${ui.focus.ring}
  }
  :where(${radioGroupPartRefs.item}:has(input:disabled)) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  :where(${radioGroupPartRefs.item}:has(input:checked:disabled)) {
    border-color: ${uiTokens.line.control};
    background: ${uiTokens.surface.fill};
  }
  ${radioGroupPartRefs.item} > input {
    width: 16px;
    height: 16px;
    margin: calc((${uiTokens.type.line.bodyCompact} - 16px) / 2) 0 0;
    accent-color: ${uiTokens.action.primary};
    cursor: inherit;
  }
  ${radioGroupPartRefs.item} > input:disabled {
    opacity: 0.5;
  }
  ${radioGroupPartRefs.itemContent} {
    display: grid;
    gap: 4px;
    min-width: 0;
    line-height: ${uiTokens.type.line.bodyCompact};
    overflow-wrap: anywhere;
  }
  ${radioGroupPartRefs.itemLabel} {
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.bodyCompact};
  }
  ${radioGroupPartRefs.itemDescription} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.body};
  }
  :where(${radioGroupPartRefs.item}:has(input:disabled)) ${radioGroupPartRefs.itemDescription} {
    color: ${uiTokens.ink.tertiary};
  }
  @media (pointer: coarse) {
    ${radioGroupPartRefs.item} {
      min-height: ${uiTokens.control.large};
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${radioGroupPartRefs.item} {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    :where(${radioGroupPartRefs.item}:has(input:checked)) {
      border-color: Highlight;
    }
    :where(${radioGroupPartRefs.item}:has(input:disabled)) {
      color: GrayText;
    }
    :where(${radioGroupPartRefs.item}:has(input:disabled)) ${radioGroupPartRefs.itemDescription} {
      color: GrayText;
    }
    :where(${radioGroupPartRefs.item}:has(input:checked:disabled)) {
      border-color: GrayText;
    }
  }
`;
