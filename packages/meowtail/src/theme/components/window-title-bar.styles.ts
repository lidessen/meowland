import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";

import type { WindowTitleBar } from "../../components/window-title-bar";
import { selectorForPart } from "../selectors";
const windowTitleBarPartRefs = parts<typeof WindowTitleBar>("window-title-bar");
const bar = (part: keyof typeof windowTitleBarPartRefs) =>
  selectorForPart(windowTitleBarPartRefs[part]);

// Controls inside the bar must not start a window drag.
const controls = `${bar("root")} :is(button, a[href], input, select, textarea, label, summary, [role="button"], [role="tab"], [role="menuitem"], [contenteditable])`;

/**
 * The bar's room comes from the desktop shell: `--mygo-titlebar-height` and the left/right insets
 * clear the native window controls. Without a shell the fallbacks give a plain 32px bar. In
 * full screen the shell reports 0px and the bar collapses.
 */
export const windowTitleBarStyles = css`
  ${bar("root")} {
    --app-region: drag;
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr);
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    height: var(--mygo-titlebar-height, 32px);
    padding-inline: calc(var(--mygo-titlebar-inset-left, 0px) + 8px)
      calc(var(--mygo-titlebar-inset-right, 0px) + 8px);
    overflow: hidden;
    /* An inset hairline instead of a border, so a 0px bar (full screen) leaves nothing behind. */
    box-shadow: inset 0 calc(-1 * ${uiTokens.line.width}) 0 ${uiTokens.line.divider};
    background: ${uiTokens.surface.canvas};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
    user-select: none;
    -webkit-user-select: none;
    cursor: default;
  }
  ${controls} {
    --app-region: no-drag;
  }
  /* Equal side columns keep the title centred; a side never shrinks below its controls. */
  ${bar("leading")}, ${bar("trailing")} {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: max-content;
  }
  ${bar("leading")} {
    grid-column: 1;
  }
  ${bar("trailing")} {
    grid-column: 3;
    justify-content: flex-end;
  }
  ${bar("title")} {
    grid-column: 2;
    min-width: 0;
    overflow: hidden;
    color: ${uiTokens.ink.secondary};
    font-weight: ${uiTokens.type.weight.medium};
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
