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
    position: relative;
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
  /* The 16px input keeps the hit area and line rhythm; pseudo-elements paint a 14px ring and 6px dot in its grid cell. */
  ${radioGroupPartRefs.item}::before,
  ${radioGroupPartRefs.item}::after {
    content: "";
    grid-row: 1;
    grid-column: 1;
    justify-self: center;
    align-self: start;
    box-sizing: border-box;
    border-radius: 50%;
    corner-shape: round;
    pointer-events: none;
  }
  ${radioGroupPartRefs.item}::before {
    width: 14px;
    height: 14px;
    margin-block-start: calc((${uiTokens.type.line.bodyCompact} - 14px) / 2);
    border: ${uiTokens.line.width} solid
      color-mix(in srgb, ${uiTokens.ink.primary} 45%, transparent);
    background-color: transparent;
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${radioGroupPartRefs.item}::after {
    width: 6px;
    height: 6px;
    margin-block-start: calc((${uiTokens.type.line.bodyCompact} - 6px) / 2);
    background-color: ${uiTokens.surface.knockout};
    opacity: 0;
    transition: opacity ${uiTokens.motion.instant} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    :where(${radioGroupPartRefs.item}:hover:not([data-readonly], :has(input:disabled))) {
      background: ${uiTokens.state.hover};
    }
    :where(
    ${radioGroupPartRefs.item}:hover:not([data-readonly], :has(input:disabled), :has(input:checked))
    )::before {
      border-color: color-mix(in srgb, ${uiTokens.ink.primary} 55%, transparent);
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
  :where(${radioGroupPartRefs.item}:has(input:checked))::before {
    border-color: ${uiTokens.accent.base};
    background-color: ${uiTokens.accent.base};
  }
  :where(${radioGroupPartRefs.item}:has(input:checked))::after {
    opacity: 1;
  }
  @media (hover: hover) {
    :where(
    ${radioGroupPartRefs.item}:hover:not([data-readonly], :has(input:disabled)):has(input:checked)
    )::before {
      border-color: color-mix(in srgb, ${uiTokens.accent.base} 85%, ${uiTokens.surface.canvas});
      background-color: color-mix(in srgb, ${uiTokens.accent.base} 88%, ${uiTokens.surface.canvas});
    }
  }
  :where(
  ${radioGroupPartRefs.root}:is([aria-invalid="true"], [data-invalid]) ${radioGroupPartRefs.item}:not(:has(input:disabled)),
  ${radioGroupPartRefs.item}:is([aria-invalid="true"], [data-invalid]):not(:has(input:disabled))
  )::before {
    border-color: ${uiTokens.status.danger};
  }
  :where(${radioGroupPartRefs.item}:not(:where([data-meowtail-focus-modality="pointer"] *)):has(input:focus-visible)) {
    z-index: 1;
    ${ui.focus.inset}
  }
  :where(${radioGroupPartRefs.item}:has(input:disabled)) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  :where(${radioGroupPartRefs.item}:has(input:disabled))::before {
    opacity: 0.55;
  }
  :where(${radioGroupPartRefs.item}:has(input:checked:disabled)) {
    border-color: ${uiTokens.line.control};
    background: ${uiTokens.surface.fill};
  }
  ${radioGroupPartRefs.item} > input {
    grid-row: 1;
    grid-column: 1;
    width: 16px;
    height: 16px;
    margin: calc((${uiTokens.type.line.bodyCompact} - 16px) / 2) 0 0;
    opacity: 0;
    cursor: inherit;
  }
  ${radioGroupPartRefs.itemContent} {
    grid-row: 1;
    grid-column: 2;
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
    ${radioGroupPartRefs.item},
    ${radioGroupPartRefs.item}::before,
    ${radioGroupPartRefs.item}::after {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    ${radioGroupPartRefs.item}::before,
    ${radioGroupPartRefs.item}::after {
      content: none;
    }
    ${radioGroupPartRefs.item} > input {
      opacity: 1;
      &:focus-visible {
        outline: revert;
        outline-offset: revert;
      }
    }
    /* The row already paints the keyboard focus outline; keep the input's own native ring only as a fallback. */
    :where(${radioGroupPartRefs.item}:not(:where([data-meowtail-focus-modality="pointer"] *)):has(input:focus-visible)) > input:focus-visible {
      outline: none;
      outline-offset: 0;
    }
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
