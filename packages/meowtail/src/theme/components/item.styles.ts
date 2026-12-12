import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Item } from "../../components/item";
import { itemOptions } from "../../components/item.options";
import { ui } from "../utilities";
const itemPartRefs = parts<typeof Item>("item");
export const itemStyles = css`
  ${itemPartRefs.root} {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    min-height: 40px;
    padding: 8px 12px;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.row};
    background: transparent;
    color: ${uiTokens.ink.primary};
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
    text-align: start;
  }
  ${itemPartRefs.root} {
    ${itemOptions.when({ size: "small" })} {
      min-height: 34px;
      padding: 6px 8px;
      font-size: ${uiTokens.type.label};
      line-height: ${uiTokens.type.line.label};
    }
  }
  ${itemPartRefs.root} {
    ${itemOptions.when({ density: "compact" })} {
      min-height: 0;
      padding: 6px 10px;
      gap: 10px;
    }
  }
  /* A dense row scans down the left edge: one line of title, one of facts, and the trailing
     facts (age, a tag) on the title's line instead of centered on the row. */
  ${itemPartRefs.root}[${itemOptions.attribute("density")}="compact"] :is(${itemPartRefs.title}, ${itemPartRefs.description}) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${itemPartRefs.root}[${itemOptions.attribute("density")}="compact"] ${itemPartRefs.content} {
    gap: 0;
  }
  ${itemPartRefs.root}[${itemOptions.attribute("density")}="compact"] ${itemPartRefs.trailing} {
    align-self: flex-start;
    height: 1lh;
    flex-wrap: nowrap;
    font-variant-numeric: tabular-nums;
  }
  ${itemPartRefs.root} {
    ${itemOptions.when({ variant: "outline" })} {
      border-color: ${uiTokens.line.edge};
      background: ${uiTokens.surface.raised};
    }
  }
  /* An item with a line stacks the line over its panel; the line owns the padding. */
  ${itemPartRefs.root}:has(> ${itemPartRefs.line}) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    min-height: 0;
    padding: 0;
  }
  ${itemPartRefs.line},
  ${itemPartRefs.root} > button${itemPartRefs.content} {
    padding: ${uiTokens.space.insetBlock} ${uiTokens.space.insetInline};
  }
  ${itemPartRefs.line} {
    display: flex;
    flex-wrap: wrap;
    min-width: 0;
    align-items: center;
    gap: 8px 16px;
  }
  ${itemPartRefs.line} > ${itemPartRefs.content} {
    flex: 1 1 ${uiTokens.layout.gridCompact};
    gap: 1px;
  }
  ${itemPartRefs.heading} {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
  }
  ${itemPartRefs.tags} {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  ${itemPartRefs.status} {
    display: inline-flex;
    align-items: center;
    flex: 0 1 auto;
    min-width: 0;
    gap: 6px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    overflow-wrap: anywhere;
  }
  ${itemPartRefs.actions} {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    flex: 0 0 auto;
    max-width: 100%;
    gap: 6px;
  }
  ${itemPartRefs.panel} {
    padding: ${uiTokens.space.insetBlock} ${uiTokens.space.insetInline};
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    background: ${uiTokens.surface.fill};
  }
  ${itemPartRefs.root}[data-open] {
    background: ${uiTokens.surface.fill};
  }
  /* An item standing alone with the accent tone is a summary: it carries its own outline. */
  ${itemPartRefs.root} {
    ${itemOptions.when({ tone: "accent" })} {
      border: ${uiTokens.line.width} solid ${uiTokens.accent.line};
      border-radius: ${uiTokens.radius.card};
      background: ${uiTokens.accent.soft};
    }
  }
  a${itemPartRefs.root} {
    text-decoration: none;
  }
  button${itemPartRefs.root},
  a${itemPartRefs.root} {
    cursor: pointer;
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  button${itemPartRefs.root}:hover:not(:disabled, [data-selected], [data-current]),
  a${itemPartRefs.root}:hover:not([data-selected], [data-current]) {
    background: ${uiTokens.state.hover};
  }
  /* Selected takes the one selection tint used by navigation, tables and choices; an open
     disclosure is a pressed state, not a selection. */
  ${itemPartRefs.root}:is([data-selected], [data-current]) {
    background: ${uiTokens.accent.selected};
  }
  button${itemPartRefs.root}[aria-expanded="true"] {
    background: ${uiTokens.state.active};
  }
  button${itemPartRefs.root}:focus-visible,
  a${itemPartRefs.root}:focus-visible {
    ${ui.focus.ring}
  }
  button${itemPartRefs.root}:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  ${itemPartRefs.leading},
  ${itemPartRefs.trailing} {
    display: inline-flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    flex: 0 0 auto;
    color: ${uiTokens.ink.secondary};
  }
  /* The leading mark centers on the title's first line, whether it is an icon or a state dot. */
  ${itemPartRefs.leading} {
    align-self: flex-start;
    height: 1lh;
  }
  ${itemPartRefs.content} {
    display: grid;
    gap: 2px;
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  /* The record owns selection. Its main action and trailing control have separate hit areas. */
  ${itemPartRefs.root}:has(> button${itemPartRefs.content}) {
    padding: 0;
    padding-inline-end: ${uiTokens.space.insetInline};
  }
  ${itemPartRefs.root} > button${itemPartRefs.content} {
    border: 0;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  ${itemPartRefs.root} > button${itemPartRefs.content}:focus-visible {
    ${ui.focus.inset}
  }
  @media (hover: hover) {
    ${itemPartRefs.root}:not([data-selected], [data-current]):has(> button${itemPartRefs.content}:enabled:hover) {
      background: ${uiTokens.state.hover};
    }
  }
  ${itemPartRefs.title} {
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${itemPartRefs.meta},
  ${itemPartRefs.description},
  ${itemPartRefs.trailing} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }
  ${itemPartRefs.meta} {
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${itemPartRefs.trailing} {
    max-width: 40%;
    min-width: 0;
    overflow-wrap: anywhere;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  @media (prefers-reduced-motion: reduce) {
    button${itemPartRefs.root},
    a${itemPartRefs.root} {
      transition: none;
    }
  }
`;
