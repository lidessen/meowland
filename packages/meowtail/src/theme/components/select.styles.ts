import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { selectorForPart } from "../selectors";

import type { Select } from "../../components/select";
const selectPartRefs = parts<typeof Select>("select");
const pointerContent = `:where(${selectorForPart(selectPartRefs.content)}:not([data-keyboard-navigation]))`;
const hoveredItem = `${selectorForPart(selectPartRefs.item)}:hover:not(:disabled)`;
export const selectStyles = css`
  ${selectPartRefs.root} {
    position: relative;
    min-width: 0;
  }
  /* Surface, height and states come from the shared field surface. */
  ${selectPartRefs.trigger} {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    /* The chevron sits where the NativeSelect draws its own. */
    padding-block: 0;
    padding-inline: ${uiTokens.control.fieldInset} 10px;
    text-align: start;
    cursor: pointer;
  }
  ${selectPartRefs.trigger}[aria-expanded="true"]:not([aria-invalid="true"]) {
    border-color: ${uiTokens.state.focus};
    box-shadow: ${uiTokens.shadow.field};
  }
  ${selectPartRefs.trigger}[data-readonly] {
    cursor: default;
  }
  ${selectPartRefs.value} {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${selectPartRefs.value}[data-empty] {
    color: ${uiTokens.ink.secondary};
  }
  ${selectPartRefs.icon} {
    display: flex;
    flex: none;
    color: ${uiTokens.ink.secondary};
  }
  ${selectPartRefs.icon} svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
  }
  ${selectPartRefs.indicator} {
    display: flex;
    flex: none;
    color: ${uiTokens.ink.secondary};
  }
  ${selectPartRefs.indicator} svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
  }
  ${selectPartRefs.content} {
    padding: 6px;
    width: min(var(--anchor-fit-width), var(--available-width));
    border: 1px solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.overlay};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.float};
  }
  ${selectPartRefs.list} {
    display: grid;
    gap: 0;
  }
  ${selectPartRefs.search} {
    box-sizing: border-box;
    width: 100%;
    min-height: 32px;
    padding: 4px 8px;
    margin-bottom: 4px;
    border: 1px solid ${uiTokens.line.control};
    border-radius: ${uiTokens.radius.field};
    background: ${uiTokens.surface.field};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    transition:
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${selectPartRefs.search}:focus-visible {
    border-color: ${uiTokens.state.focus};
    box-shadow: 0 0 0 3px ${uiTokens.state.focusRing};
    outline: none;
  }
  ${selectPartRefs.search}::placeholder {
    color: ${uiTokens.ink.secondary};
  }
  ${selectPartRefs.empty} {
    margin: 0;
    padding: ${uiTokens.space.section} ${uiTokens.control.inset};
    color: ${uiTokens.ink.secondary};
  }
  ${selectPartRefs.item}[hidden],
  ${selectPartRefs.groupLabel}[hidden],
  ${selectPartRefs.empty}[hidden] {
    display: none;
  }
  /* Group labels and separators match Menu: small uppercase heading, full-bleed band. */
  ${selectPartRefs.groupLabel} {
    padding: 8px 10px 4px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.micro};
    font-weight: ${uiTokens.type.weight.medium};
    letter-spacing: ${uiTokens.type.trackingCaps};
    text-transform: uppercase;
  }
  ${selectPartRefs.groupLabel}:not(:first-child) {
    border-top: 1px solid ${uiTokens.line.divider};
    margin: 4px -6px 0;
    padding-inline: 16px;
  }
  /* Label above an optional description, with the selection mark in its own column. */
  ${selectPartRefs.item} {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr) ${uiTokens.icon.small};
    align-items: center;
    align-content: center;
    column-gap: 6px;
    width: 100%;
    min-height: 32px;
    padding: 6px 10px;
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    text-align: start;
    cursor: pointer;
    overflow-wrap: anywhere;
    transition: color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${selectPartRefs.item}::after {
    content: "";
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    line-height: 1;
    text-align: center;
  }
  ${selectPartRefs.itemLabel},
  ${selectPartRefs.itemDescription} {
    grid-column: 1;
    min-width: 0;
  }
  ${selectPartRefs.itemDescription} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${selectPartRefs.itemDescription}[hidden] {
    display: none;
  }
  ${selectPartRefs.item}[aria-selected="true"]::after {
    content: "✓";
    color: ${uiTokens.accent.ink};
  }
  ${selectPartRefs.item}[aria-selected="true"] {
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${selectPartRefs.item}:focus {
    outline: none;
  }
  /* Keep keyboard position visible independently of the selection mark. */
  ${selectPartRefs.item}[data-highlighted]:not(:disabled) {
    background-color: ${uiTokens.state.active};
  }
  ${selectPartRefs.item}:disabled {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  ${selectPartRefs.native} {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    /* Keep the native option label inside the one-pixel validation control. */
    contain: paint;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${selectPartRefs.validation} {
    display: block;
    margin-top: ${uiTokens.space.group};
    color: ${uiTokens.status.danger};
    font-size: ${uiTokens.type.caption};
  }
  ${selectPartRefs.validation}:empty {
    display: none;
  }
  @media (hover: hover) {
    ${selectPartRefs.trigger}:hover:not(:disabled):not([data-readonly]):not([aria-invalid="true"]):not([aria-expanded="true"]) {
      border-color: ${uiTokens.line.controlHover};
    }
    ${pointerContent} ${hoveredItem}:where(:not([data-highlighted])) {
      background-color: ${uiTokens.state.hover};
    }
    ${pointerContent} ${hoveredItem}[data-highlighted] {
      background-color: color-mix(in srgb, ${uiTokens.state.active}, ${uiTokens.ink.primary} 4%);
    }
    /* Pointer movement owns the fill while an enabled option is under the pointer. */
    ${pointerContent}:has(:where(${hoveredItem})) ${selectPartRefs.item}[data-highlighted]:not(:disabled):where(:not(:hover)) {
      background-color: transparent;
    }
  }
  @media (pointer: coarse) {
    ${selectPartRefs.trigger},
    ${selectPartRefs.search},
    ${selectPartRefs.item} {
      min-height: 44px;
      font-size: ${uiTokens.type.touchField};
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${selectPartRefs.trigger},
    ${selectPartRefs.search},
    ${selectPartRefs.item} {
      transition: none;
    }
  }
`;
