import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Pagination } from "../../components/pagination";
import { ui } from "../utilities";
const pagination = parts<typeof Pagination>("pagination");
export const paginationStyles = css`
  /* A container, so narrower bars trade numbered pages for the page fact and then icon controls. */
  ${pagination.root} {
    container: meowui-pagination / inline-size;
    box-sizing: border-box;
    width: 100%;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-width: 0;
    ${ui.text.body}
  }
  /* Equal tracks sized to the widest entry (always pageCount) keep Next stationary while paging. */
  ${pagination.list} {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(max-content, 1fr);
    align-items: center;
    gap: 4px;
    min-width: 0;
    margin: 0;
    padding: 0;
    overflow-x: auto;
    list-style: none;
  }
  ${pagination.list}[hidden],
  ${pagination.list}:empty {
    display: none;
  }
  ${pagination.item} {
    display: contents;
  }
  ${pagination.previous}, ${pagination.next}, ${pagination.page} {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: ${uiTokens.control.regular};
    min-height: ${uiTokens.control.regular};
    padding: 0 10px;
    border: 0;
    border-radius: ${uiTokens.radius.lg};
    background: transparent;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body}
      ${uiTokens.type.sans};
    font-variant-numeric: tabular-nums;
    ${ui.interactive.flat}
    @media (hover: hover) {
      &:hover:not([aria-disabled="true"]) {
        color: ${uiTokens.ink.primary};
      }
    }
    /* Tertiary ink alone is too close to the resting ink; fade like a disabled Button. */
    &[aria-disabled="true"] {
      opacity: 0.4;
    }
  }
  ${pagination.previous}, ${pagination.next} {
    position: relative;
    flex-shrink: 0;
    white-space: nowrap;
  }
  /* Keep 1–2 digit pages square while giving wider totals room without shifting neighbors. */
  ${pagination.page} {
    width: 100%;
    padding: 0 6px;
    &:focus-visible {
      outline-offset: -2px;
    }
  }
  ${pagination.previous} svg,
  ${pagination.next} svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
    flex-shrink: 0;
  }
  /* The current page is where the reader is, painted like the current navigation item. */
  ${pagination.page}[aria-current="page"] {
    color: ${uiTokens.ink.primary};
    background-color: ${uiTokens.accent.selected};
  }
  /* Hover and busy keep the current page as it is: it is still where the reader is. */
  ${pagination.page}[aria-current="page"]:is(:hover, [aria-disabled="true"]) {
    color: ${uiTokens.ink.primary};
    background-color: ${uiTokens.accent.selected};
    opacity: 1;
  }
  ${pagination.gap} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: ${uiTokens.control.regular};
    min-height: ${uiTokens.control.regular};
    color: ${uiTokens.ink.tertiary};
  }
  ${pagination.status} {
    box-sizing: border-box;
    min-width: 12ch;
    padding-inline: ${uiTokens.space.group};
    color: ${uiTokens.ink.secondary};
    font-variant-numeric: tabular-nums;
    text-align: center;
    overflow-wrap: anywhere;
  }
  /* With a non-empty list the numbered pages carry the position; empty or narrow bars show the fact. */
  ${pagination.list}:where(:not([hidden]):not(:empty)) + ${pagination.status} {
    display: none;
  }
  @container meowui-pagination (max-width: 32rem) {
    ${pagination.list} {
      display: none;
    }
    ${pagination.list} + ${pagination.status} {
      display: block;
    }
    ${pagination.status} {
      flex: 1 1 auto;
      min-width: 0;
      padding-inline: 0;
    }
  }
  @container meowui-pagination (max-width: 24rem) {
    ${pagination.previous}, ${pagination.next} {
      width: ${uiTokens.control.regular};
      padding: 0;
      gap: 0;
    }
    ${pagination.previous} > span,
    ${pagination.next} > span {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
  }
  ${pagination.root}[aria-busy="true"] {
    cursor: progress;
  }
`;
