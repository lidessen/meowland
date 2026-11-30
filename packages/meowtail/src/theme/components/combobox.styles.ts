import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Combobox } from "../../components/combobox";
const combobox = parts<typeof Combobox>("combobox");
export const comboboxStyles = css`
  ${combobox.root} {
    min-width: 0;
  }
  /* Surface, height and states come from the shared field surface. */
  ${combobox.input} {
    width: 100%;
    padding: 0 ${uiTokens.control.fieldInset};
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
  ${combobox.item}[aria-selected="true"] {
    background: ${uiTokens.state.hover};
  }
  ${combobox.item}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  @media (hover: hover) {
    ${combobox.item}:hover:not([aria-disabled="true"]) {
      background: ${uiTokens.state.hover};
    }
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
    ${combobox.input},
    ${combobox.item} {
      min-height: 44px;
      font-size: ${uiTokens.type.touchField};
    }
  }
`;
