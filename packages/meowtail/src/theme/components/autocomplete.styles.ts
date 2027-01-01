import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { selectorForPart } from "../selectors";
import type { Autocomplete } from "../../components/autocomplete";
const autocomplete = parts<typeof Autocomplete>("autocomplete");
const root = selectorForPart(autocomplete.root);
const input = selectorForPart(autocomplete.input);
const triggerPart = selectorForPart(autocomplete.trigger);
const trigger = `${triggerPart}:where(:not([hidden]):has(> svg:only-child))`;
const paired = `:where(${root}:has(> ${input}:not([hidden])):has(> ${triggerPart}:not([hidden]) > svg:only-child))`;
export const autocompleteStyles = css`
  ${autocomplete.root} {
    min-width: 0;
  }
  /* Surface, height and states come from the shared field surface. */
  ${autocomplete.input} {
    width: 100%;
    padding: 0 ${uiTokens.control.fieldInset};
  }
  /* A direct icon trigger shares the field box with the input. */
  ${paired} {
    --suggestion-trigger-width: calc(${uiTokens.icon.small} + 20px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  ${paired} > ${autocomplete.input},
  ${paired} > ${trigger} {
    grid-area: 1 / 1;
  }
  ${paired} > ${autocomplete.input} {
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
  ${autocomplete.input}::placeholder {
    color: ${uiTokens.ink.secondary};
  }
  ${autocomplete.content} {
    padding: 6px;
    width: min(var(--anchor-fit-width), var(--available-width));
    border: 1px solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.overlay};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.float};
  }
  ${autocomplete.list} {
    display: grid;
  }
  ${autocomplete.list}:empty {
    display: none;
  }
  ${autocomplete.item} {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 2px;
    min-height: 32px;
    padding: 6px 10px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  /* The keyboard position is independent of pointer hover. */
  ${autocomplete.item}[data-highlighted]:not([aria-disabled="true"]) {
    background-color: ${uiTokens.state.active};
  }
  ${autocomplete.item}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  @media (hover: hover) {
    ${autocomplete.item}:hover:not([aria-disabled="true"]):where(:not([data-highlighted])) {
      background-color: ${uiTokens.state.hover};
    }
    ${autocomplete.item}[data-highlighted]:hover:not([aria-disabled="true"]) {
      background-color: color-mix(in srgb, ${uiTokens.state.active}, ${uiTokens.ink.primary} 4%);
    }
  }
  ${autocomplete.itemLabel},
  ${autocomplete.itemDescription} {
    min-width: 0;
  }
  ${autocomplete.itemDescription} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${autocomplete.itemDescription}[hidden],
  ${autocomplete.item}[hidden],
  ${autocomplete.status}[hidden],
  ${autocomplete.empty}[hidden] {
    display: none;
  }
  ${autocomplete.status}, ${autocomplete.empty} {
    margin: 0;
    padding: 6px 10px;
    color: ${uiTokens.ink.secondary};
  }
  @media (pointer: coarse) {
    ${paired} {
      --suggestion-trigger-width: ${uiTokens.control.large};
    }
    ${autocomplete.input},
    ${autocomplete.item} {
      min-height: ${uiTokens.control.large};
      font-size: ${uiTokens.type.touchField};
    }
  }
`;
