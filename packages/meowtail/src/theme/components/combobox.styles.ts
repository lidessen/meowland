import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { selectorForPart } from "../selectors";
import type { Combobox } from "../../components/combobox";
const combobox = parts<typeof Combobox>("combobox");
const root = selectorForPart(combobox.root);
const native = selectorForPart(combobox.native);
const input = selectorForPart(combobox.input);
const triggerPart = selectorForPart(combobox.trigger);
const trigger = `${triggerPart}:where(:not([hidden]):has(> svg:only-child))`;
const paired = `:where(${root}:has(> ${input}:not([hidden])):has(> ${triggerPart}:not([hidden]) > svg:only-child))`;
const pointerContent = `:where(${selectorForPart(combobox.content)}:not([data-keyboard-navigation]))`;
const hoveredItem = `${selectorForPart(combobox.item)}:hover:not([aria-disabled="true"])`;
export const comboboxStyles = css`
  ${combobox.root} {
    min-width: 0;
  }
  /* Hide the enhancement trigger while the native fallback select is active. */
  :where(${root}:has(> ${native}:not([hidden]))) ${combobox.trigger} {
    display: none;
  }
  /* Match the native single-line select appearance when unenhanced. */
  ${native} {
    appearance: none;
    width: 100%;
    padding-block: 0;
    padding-inline: ${uiTokens.control.fieldInset} 34px;
    text-overflow: ellipsis;
    background-image: ${uiTokens.glyph.selectChevron};
    background-position: right 10px center;
    background-size: 14px 14px;
    background-repeat: no-repeat;
  }
  :where(${native}:dir(rtl)) {
    background-position: left 10px center;
  }
  :where(${native}:not(:disabled)) {
    cursor: pointer;
  }
  @media (forced-colors: active) {
    ${native} {
      appearance: auto;
      background-image: none;
    }
  }
  /* Surface, height and states come from the shared field surface. */
  ${combobox.input} {
    width: 100%;
    padding: 0 ${uiTokens.control.fieldInset};
  }
  ${combobox.input}[aria-expanded="true"]:not([aria-invalid="true"]):not(:focus-visible) {
    border-color: ${uiTokens.state.focus};
    box-shadow: ${uiTokens.shadow.field};
  }
  /* Truncate overflowing values only when unfocused so editing keeps native scrolling. */
  :where(${input}:not(:focus)) {
    text-overflow: ellipsis;
  }
  /* A direct icon trigger shares the field box with the input. */
  ${paired} {
    --suggestion-trigger-width: calc(${uiTokens.icon.small} + 20px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  ${paired} > ${combobox.input},
  ${paired} > ${trigger} {
    grid-area: 1 / 1;
  }
  ${paired} > ${combobox.input} {
    padding-inline-end: calc(var(--suggestion-trigger-width) + 1px);
  }
  ${paired} > ${trigger} {
    display: grid;
    place-items: center;
    justify-self: end;
    z-index: 1;
    box-sizing: border-box;
    width: var(--suggestion-trigger-width);
    margin: 1px;
    padding: 0;
    border: 0;
    border-radius: max(0px, calc(${uiTokens.radius.field} - 1px));
    background: transparent;
    color: ${uiTokens.ink.secondary};
    cursor: pointer;
    @media (hover: hover) {
      &:hover:not(:disabled, [aria-disabled="true"]) {
        color: ${uiTokens.ink.primary};
        background: ${uiTokens.state.hover};
      }
    }
    &:focus-visible {
      outline: 2px solid ${uiTokens.state.focus};
      outline-offset: 0;
    }
    &:is(:disabled, [aria-disabled="true"]) {
      color: ${uiTokens.ink.tertiary};
      cursor: not-allowed;
    }
    & > svg {
      width: ${uiTokens.icon.small};
      height: ${uiTokens.icon.small};
    }
  }
  ${combobox.input}::placeholder {
    color: ${uiTokens.ink.secondary};
  }
  ${combobox.content} {
    padding: 6px;
    width: min(var(--anchor-fit-width), var(--available-width));
    border: 1px solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.overlay};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.float};
  }
  ${combobox.list} {
    display: grid;
  }
  ${combobox.list}:empty {
    display: none;
  }
  ${combobox.item} {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr) ${uiTokens.icon.small};
    align-content: center;
    gap: 2px 6px;
    min-height: 32px;
    padding: 6px 10px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  ${combobox.item}::after {
    content: "";
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    line-height: 1;
    text-align: center;
  }
  ${combobox.item}[data-selected]::after {
    content: "✓";
    color: ${uiTokens.accent.ink};
  }
  ${combobox.item}[data-selected] {
    font-weight: ${uiTokens.type.weight.medium};
  }
  /* The keyboard position is independent of pointer hover. */
  ${combobox.item}[data-highlighted]:not([aria-disabled="true"]) {
    background-color: ${uiTokens.state.active};
  }
  ${combobox.item}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  @media (hover: hover) {
    ${pointerContent} ${hoveredItem}:where(:not([data-highlighted])) {
      background-color: ${uiTokens.state.hover};
    }
    ${pointerContent} ${hoveredItem}[data-highlighted] {
      background-color: color-mix(in srgb, ${uiTokens.state.active}, ${uiTokens.ink.primary} 4%);
    }
  }
  ${combobox.itemLabel},
  ${combobox.itemDescription} {
    grid-column: 1;
    min-width: 0;
  }
  ${combobox.itemDescription} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${combobox.itemDescription}[hidden],
  ${combobox.item}[hidden],
  ${combobox.status}[hidden],
  ${combobox.empty}[hidden] {
    display: none;
  }
  ${combobox.status}, ${combobox.empty} {
    margin: 0;
    padding: 6px 10px;
    color: ${uiTokens.ink.secondary};
  }
  @media (pointer: coarse) {
    ${paired} {
      --suggestion-trigger-width: ${uiTokens.control.large};
    }
    ${combobox.input},
    ${combobox.item} {
      min-height: ${uiTokens.control.large};
      font-size: ${uiTokens.type.touchField};
    }
  }
`;
