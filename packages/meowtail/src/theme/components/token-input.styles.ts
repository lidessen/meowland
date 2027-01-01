import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";
import type { TokenInput } from "../../components/token-input";
const tokenInput = parts<typeof TokenInput>("token-input");
export const tokenInputStyles = css`
  ${tokenInput.root} {
    min-width: 0;
  }
  /* Surface, height and states come from the shared field surface; tokens sit inside its box. */
  ${tokenInput.control} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    width: 100%;
    /* Three px around a 28px token keeps one row at the 36px control height. */
    padding: 3px;
    cursor: text;
  }
  /* Read-only keeps the tokens at full contrast on a fill and does not invite typing. */
  ${tokenInput.control}:has(${tokenInput.input}[readonly]) {
    background: ${uiTokens.surface.fill};
    cursor: default;
  }
  ${tokenInput.control}:has(${tokenInput.input}[readonly]:not([aria-invalid="true"])) {
    border-color: transparent;
  }
  ${tokenInput.control}:has(${tokenInput.input}[readonly]:focus-visible:not([aria-invalid="true"])) {
    border-color: ${uiTokens.state.focus};
  }
  ${tokenInput.control}:has(${tokenInput.input}:disabled) {
    cursor: not-allowed;
  }
  ${tokenInput.list} {
    display: contents;
    list-style: none;
  }
  ${tokenInput.token} {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    max-width: 100%;
    min-height: calc(${uiTokens.control.regular} - 8px);
    padding: 0 2px 0 8px;
    border-radius: ${uiTokens.radius.md};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
    cursor: default;
  }
  /* Keep tokens distinct when the surrounding control steps back onto surface.fill. */
  ${tokenInput.control}:has(${tokenInput.input}:is([readonly], :disabled)) ${tokenInput.token}:not([data-invalid]) {
    background: ${uiTokens.surface.raised};
    box-shadow: inset 0 0 0 ${uiTokens.line.width} ${uiTokens.line.control};
  }
  ${tokenInput.control}:has(${tokenInput.input}:disabled) ${tokenInput.token}:not([data-invalid]) {
    color: ${uiTokens.ink.tertiary};
    box-shadow: inset 0 0 0 ${uiTokens.line.width} ${uiTokens.line.divider};
  }
  /* An unresolved token takes the danger edge; its name carries the reason. */
  ${tokenInput.token}[data-invalid] {
    box-shadow: inset 0 0 0 1px ${uiTokens.status.danger};
    color: ${uiTokens.status.danger};
  }
  ${tokenInput.token}:has(${tokenInput.remove}:focus-visible) {
    ${ui.focus.ring}
  }
  ${tokenInput.label} {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${tokenInput.invalid} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${tokenInput.remove} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 20px;
    height: 20px;
    padding: 0;
    border: 0;
    border-radius: ${uiTokens.radius.sm};
    background: transparent;
    color: ${uiTokens.ink.secondary};
    cursor: pointer;
  }
  /* The token draws the ring; the button keeps only its press feedback. */
  ${tokenInput.remove}:focus-visible {
    outline: none;
  }
  @media (hover: hover) {
    ${tokenInput.remove}:hover:not(:disabled) {
      background: ${uiTokens.state.hover};
      color: ${uiTokens.ink.primary};
    }
  }
  ${tokenInput.remove}:active:not(:disabled) {
    background: ${uiTokens.state.active};
    color: ${uiTokens.ink.primary};
  }
  ${tokenInput.remove}:disabled {
    cursor: not-allowed;
  }
  ${tokenInput.remove} svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
  }
  ${tokenInput.input} {
    flex: 1 1 96px;
    /* Keep the draft comfortable at normal widths without overflowing a narrow field. */
    min-width: min(96px, 100%);
    min-height: calc(${uiTokens.control.regular} - 8px);
    padding: 0 6px;
    border: 0;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  ${tokenInput.input}::placeholder {
    color: ${uiTokens.ink.secondary};
  }
  ${tokenInput.input}:disabled {
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    ${tokenInput.token},
    ${tokenInput.input} {
      min-height: calc(${uiTokens.control.large} - 8px);
    }
    ${tokenInput.remove} {
      position: relative;
      width: calc(${uiTokens.control.large} - 8px);
      height: calc(${uiTokens.control.large} - 8px);
    }
    ${tokenInput.remove}::after {
      content: "";
      position: absolute;
      inset: -4px;
    }
  }
`;
