import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Autocomplete } from "../../components/autocomplete";
const autocomplete = parts<typeof Autocomplete>("autocomplete");
export const autocompleteStyles = css`
  ${autocomplete.root} {
    min-width: 0;
  }
  /* Surface, height and states come from the shared field surface. */
  ${autocomplete.input} {
    width: 100%;
    padding: 0 ${uiTokens.control.fieldInset};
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
    gap: 2px;
    min-height: 32px;
    padding: 6px 10px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  /* The active option is where the arrow keys are; it is painted like a focused menu item. */
  ${autocomplete.item}[aria-selected="true"] {
    background: ${uiTokens.state.hover};
  }
  ${autocomplete.item}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  @media (hover: hover) {
    ${autocomplete.item}:hover:not([aria-disabled="true"]) {
      background: ${uiTokens.state.hover};
    }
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
    ${autocomplete.input},
    ${autocomplete.item} {
      min-height: 44px;
      font-size: ${uiTokens.type.touchField};
    }
  }
`;
