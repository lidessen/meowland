import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";
import type { Checkbox } from "../../components/checkbox";
import type { Switch } from "../../components/switch";
import { ui } from "../utilities";
const checkboxPartRefs = parts<typeof Checkbox>("checkbox");
const switchPartRefs = parts<typeof Switch>("switch");
export const checkboxSwitchStyles = css`
  :where(${checkboxPartRefs.root}, ${switchPartRefs.root}) {
    position: relative;
    /* Grid aligns wrapped labels to the first line while keeping single-line rows centered in 44px touch targets. */
    display: inline-grid;
    grid-auto-flow: column;
    align-items: start;
    align-content: center;
    justify-content: start;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    cursor: pointer;
  }
  :where(${checkboxPartRefs.label}, ${switchPartRefs.label}) {
    min-width: 0;
    cursor: inherit;
    overflow-wrap: anywhere;
  }
  /* Carry the visual gap inside the native label so clicking between control and text activates the toggle. */
  :where(
  ${checkboxPartRefs.input} + ${checkboxPartRefs.label},
  ${switchPartRefs.track} + ${switchPartRefs.label}
  ) {
    padding-inline-start: 8px;
  }
  :where(
  ${checkboxPartRefs.label}:has(+ ${checkboxPartRefs.input}),
  ${switchPartRefs.label}:has(+ ${switchPartRefs.input}, + ${switchPartRefs.track})
  ) {
    padding-inline-end: 8px;
  }
  :where(${checkboxPartRefs.root}[data-readonly], ${switchPartRefs.root}[data-readonly]) {
    cursor: default;
  }
  ${checkboxPartRefs.input} {
    width: 16px;
    height: 16px;
    margin: calc((${uiTokens.type.line.bodyCompact} - 16px) / 2) 0;
    accent-color: ${uiTokens.action.primary};
    cursor: inherit;
    transition: outline-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${switchPartRefs.input} {
    position: absolute;
    /* Anchor to cell (1, 1) so the overlay tracks align-content: center and RTL mirroring. */
    grid-row: 1 / 2;
    grid-column: 1 / 2;
    inset-block-start: calc((${uiTokens.type.line.bodyCompact} - 20px) / 2);
    inset-inline-start: 0;
    width: 36px;
    height: 20px;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }
  ${switchPartRefs.track} {
    box-sizing: border-box;
    width: 36px;
    height: 20px;
    margin-block: calc((${uiTokens.type.line.bodyCompact} - 20px) / 2);
    padding: calc(2px - ${uiTokens.line.width});
    border: ${uiTokens.line.width} solid ${uiTokens.line.control};
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: color-mix(in srgb, ${uiTokens.ink.primary} 18%, ${uiTokens.surface.fill});
    pointer-events: none;
    transition:
      background-color ${uiTokens.motion.settle} ${uiTokens.motion.ease},
      border-color ${uiTokens.motion.settle} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  ${switchPartRefs.thumb} {
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    corner-shape: round;
    background: ${uiTokens.control.knob};
    box-shadow: ${uiTokens.shadow.knob};
    transition:
      transform ${uiTokens.motion.settle} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  ${switchPartRefs.track}[data-checked] {
    border-color: transparent;
    background: ${uiTokens.action.primary};
  }
  ${switchPartRefs.track}[data-checked] ${switchPartRefs.thumb} {
    transform: translateX(16px);
    background: ${uiTokens.action.onPrimary};
  }
  ${switchPartRefs.track}[data-checked]:dir(rtl) ${switchPartRefs.thumb} {
    transform: translateX(-16px);
  }
  @media (hover: hover) {
    ${checkboxPartRefs.root}:not([data-disabled], [data-readonly]):hover ${checkboxPartRefs.input}:not(:disabled, :focus-visible) {
      outline: 3px solid ${uiTokens.state.hover};
      outline-offset: 0;
    }
    ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):hover ${switchPartRefs.track}:not([data-checked]) {
      border-color: ${uiTokens.line.controlHover};
      background: color-mix(in srgb, ${uiTokens.ink.primary} 26%, ${uiTokens.surface.fill});
    }
    ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):hover ${switchPartRefs.track}[data-checked] {
      background: ${uiTokens.action.primaryHover};
    }
  }
  ${checkboxPartRefs.root}:not([data-disabled], [data-readonly]):active ${checkboxPartRefs.input}:not(:disabled, :focus-visible) {
    outline: 3px solid ${uiTokens.state.active};
    outline-offset: 0;
  }
  ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):active ${switchPartRefs.track} {
    box-shadow: ${uiTokens.shadow.pressed};
  }
  :where(${checkboxPartRefs.input}:focus-visible, ${switchPartRefs.root}:has(${switchPartRefs.input}:focus-visible) ${switchPartRefs.track}) {
    ${ui.focus.ring}
  }
  /* Keep disabled label text at full opacity in ink.tertiary (WCAG AA) while dimming only the control graphic. */
  :where(${checkboxPartRefs.root}, ${switchPartRefs.root}):has(input:disabled) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  :where(${checkboxPartRefs.input}:disabled, ${switchPartRefs.root}:has(${switchPartRefs.input}:disabled) ${switchPartRefs.track}) {
    opacity: 0.5;
  }
  ${switchPartRefs.root}:has(input:disabled) ${switchPartRefs.thumb} {
    box-shadow: none;
  }
  @media (pointer: coarse) {
    :where(${checkboxPartRefs.root}, ${switchPartRefs.root}) {
      min-height: 44px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :where(${checkboxPartRefs.input}, ${switchPartRefs.track}, ${switchPartRefs.thumb}) {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    ${switchPartRefs.track} {
      border-color: ButtonText;
    }
    ${switchPartRefs.thumb} {
      background: ButtonText;
    }
    ${switchPartRefs.track}[data-checked] {
      border-color: Highlight;
      background: Highlight;
    }
    ${switchPartRefs.track}[data-checked] ${switchPartRefs.thumb} {
      background: HighlightText;
    }
    :where(${checkboxPartRefs.root}, ${switchPartRefs.root}):has(input:disabled) {
      color: GrayText;
    }
    ${switchPartRefs.root}:has(input:disabled) ${switchPartRefs.track} {
      border-color: GrayText;
      opacity: 1;
    }
    ${switchPartRefs.root}:has(input:disabled) ${switchPartRefs.thumb} {
      background: GrayText;
    }
    ${switchPartRefs.root}:has(input:disabled) ${switchPartRefs.track}[data-checked] {
      background: GrayText;
    }
    ${switchPartRefs.root}:has(input:disabled) ${switchPartRefs.track}[data-checked] ${switchPartRefs.thumb} {
      background: Canvas;
    }
  }
`;
