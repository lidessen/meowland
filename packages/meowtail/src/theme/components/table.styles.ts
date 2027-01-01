import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Table } from "../../components/table";
import { selectColumnWidth, tableMinWidth } from "../../components/table.options";
import { ui } from "../utilities";
const cellInset = 14;
const hostInset = css`var(--host-inset-inline, ${uiTokens.space.panel})`;
// Keep the space after the selection control when its leading edge moves with the title.
const selectionExtra = css`max(0px, ${hostInset} - ${cellInset}px)`;
const tablePartRefs = parts<typeof Table>("table");
const part = (name: keyof typeof tablePartRefs) => tablePartRefs[name];

export const tableStyles = css`
  ${part("root")} {
    min-width: 0;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${part("scroller")} {
    overflow: auto;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
  }
  ${part("table")} {
    width: 100%;
    min-width: max(24rem, ${tableMinWidth});
    border-collapse: collapse;
    table-layout: auto;
  }
  ${part("heading")},
  ${part("cell")} {
    box-sizing: border-box;
    min-width: 0;
    padding: 10px ${cellInset}px;
    overflow-wrap: anywhere;
    text-align: start;
    vertical-align: middle;
  }
  ${part("heading")}[data-align="end"],
  ${part("cell")}[data-align="end"] {
    text-align: end;
  }
  ${part("cell")}[data-align="end"] {
    font-variant-numeric: tabular-nums;
    /* Keep signed figures and amounts whole; a column grows or scrolls instead. */
    overflow-wrap: normal;
  }
  ${part("heading")} {
    position: sticky;
    top: 0;
    z-index: 1;
    padding-block: 8px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
    white-space: nowrap;
    background: ${uiTokens.surface.fill};
    box-shadow: inset 0 calc(-1 * ${uiTokens.line.width}) 0 ${uiTokens.line.divider};
  }
  ${part("heading")}:last-child ${part("resize")}::after {
    opacity: 0;
  }
  ${part("sort")} {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 20px;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: inherit;
    cursor: pointer;
  }
  ${part("heading")}[data-align="end"] ${part("sort")} {
    justify-content: flex-end;
  }
  ${part("sort")} svg {
    display: block;
    width: 12px;
    height: 12px;
    flex: none;
    color: ${uiTokens.ink.tertiary};
  }
  ${part("heading")}[aria-sort="ascending"] ${part("sort")},
  ${part("heading")}[aria-sort="descending"] ${part("sort")} {
    color: ${uiTokens.ink.primary};
  }
  ${part("heading")}[aria-sort="ascending"] ${part("sort")} svg,
  ${part("heading")}[aria-sort="descending"] ${part("sort")} svg {
    color: currentColor;
  }
  ${part("sort")}:focus-visible {
    ${ui.focus.ring}
    border-radius: ${uiTokens.radius.xs};
  }
  ${part("resize")} {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 10px;
    cursor: col-resize;
  }
  ${part("resize")}::after {
    content: "";
    position: absolute;
    inset-block: 8px;
    inset-inline-end: 4px;
    width: 1px;
    background: ${uiTokens.line.divider};
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      width ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    ${part("heading")}:hover ${part("resize")}::after,
    ${part("resize")}:hover::after {
      background: ${uiTokens.ink.secondary};
      opacity: 1;
    }
    ${part("resize")}:hover::after {
      width: 2px;
    }
  }
  /* Keyboard focus lights the existing divider instead of drawing another ring around the handle. */
  ${part("resize")}:focus-visible {
    outline: none;
  }
  ${part("heading")}:has(> ${part("resize")}:focus-visible) ${part("resize")}::after {
    background: ${uiTokens.state.focus};
    width: 2px;
    opacity: 1;
  }
  @media (forced-colors: active) {
    ${part("resize")}::after {
      forced-color-adjust: none;
      background: CanvasText;
    }
    ${part("heading")}:hover ${part("resize")}::after,
    ${part("resize")}:hover::after,
    ${part("heading")}:has(> ${part("resize")}:focus-visible) ${part("resize")}::after {
      background: Highlight;
    }
  }
  ${part("body")} > ${part("row")} > ${part("cell")} {
    transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${part("row")} + ${part("row")} > ${part("cell")} {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  @media (hover: hover) {
    ${part("body")} > ${part("row")}:hover > ${part("cell")} {
      background-color: ${uiTokens.state.hover};
    }
  }
  ${part("body")} > ${part("row")}[data-selected="true"] > ${part("cell")} {
    background-color: ${uiTokens.accent.selected};
  }
  @media (hover: hover) {
    ${part("body")} > ${part("row")}[data-selected="true"]:hover > ${part("cell")} {
      background-color: ${uiTokens.accent.selected};
      background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
    }
  }
  ${part("body")} > ${part("row")}:has(> ${part("cell")}[data-table-select] input:disabled) > ${part("cell")} {
    color: ${uiTokens.ink.tertiary};
  }
  ${part("cell")}[data-table-select],
  ${part("heading")}:has(> ${part("select")}) {
    width: ${selectColumnWidth}px;
    padding-inline: 12px;
  }
  ${part("select")} {
    display: grid;
    place-items: center;
  }
  /* A shared host owns the perimeter; each table scroller still owns overflow. */
  ${part("root")}:is([data-host-edge="shared"], [data-host-edge="bleed-inline"]) > ${part("scroller")} {
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  /* The header groups the columns without drawing a second perimeter. */
  ${part("root")}[data-host-edge="shared"] > ${part("scroller")} > ${part("table")} {
    border-collapse: separate;
    border-spacing: 0 calc(${uiTokens.space.group} / 2);

    & > ${part("header")} > ${part("row")} > ${part("heading")},
    & > ${part("body")} > ${part("row")}:is(:hover, [data-selected="true"]) > ${part("cell")} {
      &:first-child {
        border-start-start-radius: ${uiTokens.radius.row};
        border-end-start-radius: ${uiTokens.radius.row};
      }
      &:last-child {
        border-start-end-radius: ${uiTokens.radius.row};
        border-end-end-radius: ${uiTokens.radius.row};
      }
    }
    @media (hover: hover) {
      & > ${part("header")} > ${part("row")} > ${part("heading")}:not(:hover):not(:focus-within) > ${part("resize")}::after {
        opacity: 0;
      }
    }
    & > ${part("body")} > ${part("row")}:is(:hover, [data-selected="true"]) {
      & > ${part("cell")},
      & + ${part("row")} > ${part("cell")} {
        border-top-color: transparent;
      }
    }
  }

  ${part("root")}[data-host-edge="bleed-inline"] {
    margin-inline: calc(-1 * ${hostInset});

    & > ${part("scroller")} > ${part("table")} {
      &:has(> ${part("header")} > ${part("row")} > ${part("heading")} > ${part("select")}) {
        min-width: max(24rem, ${tableMinWidth} + ${selectionExtra});
      }
      & > :is(${part("header")}, ${part("body")}) > ${part("row")}
      > :is(${part("heading")}, ${part("cell")}) {
        &:first-child {
          padding-inline-start: ${hostInset};
        }
        &:last-child {
          padding-inline-end: ${hostInset};
        }
        &:first-child:has(> ${part("select")}) {
          width: calc(${selectColumnWidth}px + ${selectionExtra});
          padding-inline-end: 0;
          & > ${part("select")} {
            justify-items: start;
          }
        }
      }
    }
  }
  /* Single-DOM stacked reflow for narrow="stack": every cell stays mounted, so
     selection, sort, focus, IME and in-cell inputs survive the width transition.
     The block comes last so it can reset the edge-mode geometry above. */
  ${part("root")}[data-narrow="true"] {
    & > ${part("scroller")} > ${part("table")} {
      display: block;
      min-width: 0;
    }
    /* Screen readers keep the columns; the geometry leaves the flow. */
    & > ${part("scroller")} > ${part("table")} > ${part("header")} {
      display: block;
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} {
      display: block;
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} {
      display: block;
      & + ${part("row")} {
        border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
      }
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} > ${part("cell")} {
      /* The row owns the divider in stacked mode. */
      border-top: 0;
      overflow-wrap: anywhere;
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} > ${part("cell")}[data-label] {
      display: grid;
      grid-template-columns: minmax(0, 1fr) fit-content(68%);
      gap: ${uiTokens.space.group};
      align-items: baseline;
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} > ${part("cell")}[data-label]::before {
      content: attr(data-label);
      justify-self: start;
      color: ${uiTokens.ink.tertiary};
      font-size: ${uiTokens.type.caption};
    }
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} > ${part("cell")}[data-table-select] {
      display: block;
      width: auto;
      & ${part("select")} {
        justify-items: start;
      }
    }
    /* The edge modes round the outer corners of a floating row; the stacked band
       sits between dividers, so it stays square. */
    & > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")}:is(:hover, [data-selected="true"]) {
      & > ${part("cell")}:first-child {
        border-start-start-radius: 0;
        border-end-start-radius: 0;
      }
      & > ${part("cell")}:last-child {
        border-start-end-radius: 0;
        border-end-end-radius: 0;
      }
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${part("body")} > ${part("row")} > ${part("cell")},
    ${part("resize")}::after {
      transition: none;
    }
  }
  /* Keep a single short plain-text quantity and its unit on one line in
     end-aligned table columns, without changing stacked reflow wrapping. */
  ${part("root")}:not([data-narrow="true"]) > ${part("scroller")} > ${part("table")} > ${part("body")} > ${part("row")} > ${part("cell")}[data-align="end"][data-quantity="true"] {
    white-space: nowrap;
  }
`;
