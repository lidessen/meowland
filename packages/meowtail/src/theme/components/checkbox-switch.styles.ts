import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";
import type { Checkbox } from "../../components/checkbox";
import type { Switch } from "../../components/switch";
const checkboxPartRefs = parts<typeof Checkbox>("checkbox");
const checkboxInput = checkboxPartRefs.input;
const switchPartRefs = parts<typeof Switch>("switch");
/* The indeterminate dash matches the check glyph's slender round-cap stroke. */
const checkboxDashGlyph = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12h12'/%3E%3C/svg%3E")`;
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
  ${checkboxInput} + ${checkboxPartRefs.label},
  ${switchPartRefs.track} + ${switchPartRefs.label}
  ) {
    padding-inline-start: 8px;
  }
  :where(
  ${checkboxPartRefs.label}:has(+ ${checkboxInput}),
  ${switchPartRefs.label}:has(+ ${switchPartRefs.input}, + ${switchPartRefs.track})
  ) {
    padding-inline-end: 8px;
  }
  :where(${checkboxPartRefs.root}[data-readonly], ${switchPartRefs.root}[data-readonly]) {
    cursor: default;
  }
  ${checkboxInput} {
    width: 16px;
    height: 16px;
    margin: calc((${uiTokens.type.line.bodyCompact} - 16px) / 2) 0;
    opacity: 0;
    cursor: inherit;
  }
  ${checkboxPartRefs.root} {
    /* The 16px input keeps the hit area and line rhythm; the root paints a 14px box in its grid cell. */
    &::before,
    &::after {
      content: "";
      position: absolute;
      grid-row: 1;
      grid-column: 1;
      inset-block-start: calc((${uiTokens.type.line.bodyCompact} - 14px) / 2);
      inset-inline-start: 1px;
      box-sizing: border-box;
      width: 14px;
      height: 14px;
      pointer-events: none;
    }
    &:has(> label + input) {
      &::before,
      &::after {
        grid-column: 2;
      }
    }
    &::before {
      border: ${uiTokens.line.width} solid
        color-mix(in srgb, ${uiTokens.ink.primary} 45%, transparent);
      border-radius: ${uiTokens.radius.xs};
      background-color: transparent;
      transition:
        background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
        border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
    }
    &::after {
      background-color: ${uiTokens.surface.knockout};
      opacity: 0;
      transition: opacity ${uiTokens.motion.instant} ${uiTokens.motion.ease};
    }
    &:is([data-checked], [data-indeterminate]) {
      &::before {
        border-color: ${uiTokens.accent.base};
        background-color: ${uiTokens.accent.base};
      }
      &::after {
        opacity: 1;
      }
    }
    &:is([aria-invalid="true"], [data-invalid])::before,
    &:has(${checkboxInput}:is([aria-invalid="true"], [data-invalid]))::before {
      border-color: ${uiTokens.status.danger};
    }
    &[data-checked]::after {
      mask: ${uiTokens.glyph.check} center / 11px 11px no-repeat;
    }
    &[data-indeterminate]::after {
      mask: ${checkboxDashGlyph} center / 11px 11px no-repeat;
    }
    @media (hover: hover) {
      &:not([data-disabled], [data-readonly]):has(${checkboxInput}:not(:disabled)):hover {
        &::before {
          border-color: color-mix(in srgb, ${uiTokens.ink.primary} 55%, transparent);
          background-color: ${uiTokens.state.hover};
        }
        &:is([data-checked], [data-indeterminate])::before {
          border-color: color-mix(in srgb, ${uiTokens.accent.base} 85%, ${uiTokens.surface.canvas});
          background-color: color-mix(
            in srgb,
            ${uiTokens.accent.base} 88%,
            ${uiTokens.surface.canvas}
          );
        }
      }
    }
    &:not(:where([data-meowtail-focus-modality="pointer"] *)):has(${checkboxInput}:focus-visible) {
      &::before {
        outline: 2px solid ${uiTokens.state.focus};
        outline-offset: -1px;
      }
      &:is([data-checked], [data-indeterminate])::before {
        outline-color: ${uiTokens.state.focus};
        outline-offset: 2px;
      }
    }
    &:has(${checkboxInput}:disabled)::before {
      opacity: 0.55;
    }
    @media (prefers-reduced-motion: reduce) {
      &::before,
      &::after {
        transition: none;
      }
    }
  }
  ${switchPartRefs.input} {
    position: absolute;
    /* Anchor to the track's grid cell so the overlay tracks align-content: center and RTL mirroring. */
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
  ${switchPartRefs.root}:has(
  > ${switchPartRefs.label} + ${switchPartRefs.input},
  > ${switchPartRefs.label} + ${switchPartRefs.track}
  ) ${switchPartRefs.input} {
    grid-column: 2;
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
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.control.knob};
    box-shadow: ${uiTokens.shadow.knob};
    transition:
      transform ${uiTokens.motion.settle} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  ${switchPartRefs.track}[data-checked] {
    border-color: ${uiTokens.accent.base};
    background: ${uiTokens.accent.base};
  }
  ${switchPartRefs.track}[data-checked] ${switchPartRefs.thumb} {
    transform: translateX(16px);
    background: ${uiTokens.surface.knockout};
  }
  ${switchPartRefs.track}[data-checked]:dir(rtl) ${switchPartRefs.thumb} {
    transform: translateX(-16px);
  }
  ${switchPartRefs.root}:is([aria-invalid="true"], [data-invalid]) ${switchPartRefs.track},
  ${switchPartRefs.root}:has(${switchPartRefs.input}:is([aria-invalid="true"], [data-invalid])) ${switchPartRefs.track} {
    border-color: ${uiTokens.status.danger};
  }
  @media (hover: hover) {
    ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):hover ${switchPartRefs.track}:not([data-checked]) {
      border-color: ${uiTokens.line.controlHover};
      background: color-mix(in srgb, ${uiTokens.ink.primary} 26%, ${uiTokens.surface.fill});
    }
    ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):hover ${switchPartRefs.track}[data-checked] {
      border-color: color-mix(in srgb, ${uiTokens.accent.base} 85%, ${uiTokens.surface.canvas});
      background: color-mix(in srgb, ${uiTokens.accent.base} 88%, ${uiTokens.surface.canvas});
    }
  }
  ${switchPartRefs.root}:not([data-disabled], [data-readonly]):has(${switchPartRefs.input}:not(:disabled)):active ${switchPartRefs.track} {
    box-shadow: ${uiTokens.shadow.pressed};
  }
  ${switchPartRefs.root}:not(:where([data-meowtail-focus-modality="pointer"] *)):has(${switchPartRefs.input}:focus-visible) ${switchPartRefs.track} {
    outline: 2px solid ${uiTokens.state.focus};
    outline-offset: -1px;
    &[data-checked] {
      outline-color: ${uiTokens.state.focus};
      outline-offset: 2px;
    }
  }
  /* Keep disabled label text at full opacity in ink.tertiary (WCAG AA) while dimming only the control graphic. */
  :where(${checkboxPartRefs.root}, ${switchPartRefs.root}):has(input:disabled) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  :where(${switchPartRefs.root}:has(${switchPartRefs.input}:disabled) ${switchPartRefs.track}) {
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
    :where(${switchPartRefs.track}, ${switchPartRefs.thumb}) {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    ${checkboxPartRefs.root} {
      &::before,
      &::after {
        content: none;
      }
      input {
        opacity: 1;
        &:focus-visible {
          outline: revert;
          outline-offset: revert;
        }
      }
    }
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
