import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { SidebarContent } from "../../components/sidebar-content";
import { sidebarContentOptions } from "../../components/sidebar-content.options";
import { ui } from "../utilities";
import type { Sidebar } from "../../components/sidebar";
import { badgeOptions } from "../../components/badge.options";
import { selectorForPart } from "../selectors";
// The list inside an icon sidebar that is collapsed to its column of icons.
const collapsedSidebar = `${selectorForPart(parts<typeof Sidebar>("sidebar").root)}[data-collapsible="icon"][data-collapsed]`;
const badgeTone = badgeOptions.attribute("tone");
const sidebarContentPartRefs = parts<typeof SidebarContent>("sidebar-content");
const list = (part: keyof typeof sidebarContentPartRefs) => sidebarContentPartRefs[part];
const layout = sidebarContentOptions.attribute("layout");

export const sidebarContentStyles = css`
  ${list("root")} {
    box-sizing: border-box;
    display: grid;
    /* A sidebar that gives the list spare height keeps the rows at their size, packed at the top. */
    align-content: start;
    gap: ${uiTokens.space.section};
    min-width: 0;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }

  /* A group is one heading and its rows; the group headings carry the sidebar rhythm. */
  ${list("group")} {
    display: grid;
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  ${list("groupLabel")} {
    margin: 0;
    min-width: 0;
    padding-inline: ${uiTokens.space.group};
    /* A navigation heading reads in sentence case: a reader scans and returns to it, so it is
       not the small-caps label Menu and Select use for their short group notes. */
    color: ${uiTokens.ink.primary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.semibold};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }
  ${list("menu")} {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 0;
    min-width: 0;
    list-style: none;
  }
  /* The native list item is structural only; the row itself is the labelled part. */
  ${list("menu")} > li {
    display: grid;
    min-width: 0;
  }

  ${list("menuButton")} {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-areas:
      "icon label badge meta"
      "icon description description description";
    align-items: center;
    align-content: center;
    width: 100%;
    min-height: ${uiTokens.control.regular};
    padding: 4px ${uiTokens.space.group};
    border: 0;
    border-radius: ${uiTokens.radius.lg};
    color: ${uiTokens.ink.primary};
    background: transparent;
    font: inherit;
    line-height: inherit;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  ${list("menuButton")}:focus-visible {
    ${ui.focus.inset}
  }
  ${list("menuButton")}:is([aria-current="page"], [aria-current="location"], [aria-current="true"]) {
    color: ${uiTokens.ink.primary};
    background: ${uiTokens.accent.selected};
    font-weight: ${uiTokens.type.weight.medium};
  }
  @media (hover: hover) {
    ${list("menuButton")}:hover:not(:disabled):not([aria-disabled="true"]):not(:is([aria-current="page"], [aria-current="location"], [aria-current="true"])) {
      background: ${uiTokens.state.hover};
    }
  }
  ${list("menuButton")}:is(:disabled, [aria-disabled="true"]) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  ${list("menuButton")}:is(:disabled, [aria-disabled="true"]) ${list("menuDescription")} {
    color: inherit;
  }

  ${list("menuIcon")} {
    grid-area: icon;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    /* Center on the label's line box, not on a label plus description. */
    align-self: start;
    flex: none;
    width: ${uiTokens.icon.size};
    height: calc(${uiTokens.type.body} * ${uiTokens.type.leading});
    margin-inline-end: ${uiTokens.space.group};
    color: inherit;
  }
  ${list("menuIcon")} svg {
    display: block;
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  ${list("menuLabel")} {
    grid-area: label;
    align-self: center;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  ${list("menuDescription")} {
    grid-area: description;
    align-self: start;
    min-width: 0;
    margin-top: 2px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }
  ${list("menuBadge")} {
    grid-area: badge;
    align-self: center;
    justify-self: end;
    max-width: 100%;
    margin-inline-start: ${uiTokens.space.group};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }
  ${list("menuMeta")} {
    grid-area: meta;
    align-self: center;
    justify-self: end;
    max-width: 100%;
    margin-inline-start: ${uiTokens.space.group};
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  ${list("menuButton")}:is([aria-current="page"], [aria-current="location"], [aria-current="true"]) ${list("menuMeta")} {
    color: ${uiTokens.ink.secondary};
  }

  @media (pointer: coarse) {
    ${list("menuButton")} {
      min-height: 44px;
    }
  }

  /* Rail and bar drop badge, meta, description and group titles; the label stays the item's
     accessible name (the item carries it as aria-label). */
  ${list("root")}:is([${layout}="rail"], [${layout}="bar"]) :is(${list("menuBadge")}, ${list("menuMeta")}, ${list("menuDescription")}, ${list("groupLabel")}) {
    display: none;
  }
  ${list("root")}:is([${layout}="rail"], [${layout}="bar"]) ${list("menuIcon")} {
    align-self: center;
    margin: 0;
    height: ${uiTokens.icon.size};
  }

  /* Rail: one square icon target per item in a narrow column. */
  ${list("root")}[${layout}="rail"] ${list("menuButton")} {
    grid-template-columns: auto;
    grid-template-areas: "icon";
    place-content: center;
    place-items: center;
    width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    min-height: 0;
    padding: 0;
    justify-self: center;
  }
  @media (pointer: coarse) {
    ${list("root")}[${layout}="rail"] ${list("menuButton")} {
      width: ${uiTokens.control.large};
      height: ${uiTokens.control.large};
    }
  }
  ${list("root")}[${layout}="rail"] ${list("menuLabel")} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${list("root")}[${layout}="rail"] ${list("menu")} > li {
    justify-items: center;
  }

  /* A collapsed icon sidebar lays its items out as the rail layout does: one square icon target
     each, the label kept only as the accessible name. Group titles, descriptions and meta are
     hidden and a badge shrinks to a dot on the icon, its text kept for assistive technology. */
  ${collapsedSidebar} :is(${list("groupLabel")}, ${list("menuDescription")}, ${list("menuMeta")}) {
    display: none;
  }
  ${collapsedSidebar} ${list("menuButton")} {
    position: relative;
    grid-template-columns: auto;
    grid-template-areas: "icon";
    place-content: center;
    place-items: center;
    width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    min-height: 0;
    padding: 0;
    justify-self: center;
  }
  @media (pointer: coarse) {
    ${collapsedSidebar} ${list("menuButton")} {
      width: ${uiTokens.control.large};
      height: ${uiTokens.control.large};
    }
  }
  ${collapsedSidebar} ${list("menuIcon")} {
    align-self: center;
    margin: 0;
    height: ${uiTokens.icon.size};
  }
  ${collapsedSidebar} ${list("menuLabel")},
  ${collapsedSidebar} ${list("menuBadge")} > * {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${collapsedSidebar} ${list("menu")} > li {
    justify-items: center;
  }
  ${collapsedSidebar} ${list("menuBadge")} {
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 4px;
    width: 8px;
    height: 8px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.accent.base};
    box-shadow: 0 0 0 2px ${uiTokens.surface.canvas};
    font-size: 0;
    line-height: 0;
  }
  ${collapsedSidebar} ${list("menuBadge")}:has([${badgeTone}="warning"]) {
    background: ${uiTokens.status.warning};
  }

  /* Bar: a tab bar. Items share the row evenly, each an icon over a short caption; when they no
     longer fit their minimum the row scrolls sideways. */
  ${list("root")}[${layout}="bar"] {
    display: flex;
    /* The horizontal scroll drops the bar's automatic minimum height, so a column layout would
       squeeze it and clip the captions; the bar keeps its own height. */
    flex: none;
    align-items: stretch;
    padding: ${uiTokens.space.group};
    padding-block-end: calc(${uiTokens.space.group} + env(safe-area-inset-bottom, 0px));
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  ${list("root")}[${layout}="bar"]::-webkit-scrollbar {
    display: none;
  }
  ${list("root")}[${layout}="bar"] ${list("group")} {
    display: flex;
    flex: 1 0 auto;
    align-items: stretch;
    gap: 0;
  }
  ${list("root")}[${layout}="bar"] ${list("menu")} {
    display: flex;
    flex: 1 0 auto;
    align-items: stretch;
    gap: 4px;
  }
  ${list("root")}[${layout}="bar"] ${list("menu")} > li {
    display: flex;
    flex: 1 0 auto;
  }
  ${list("root")}[${layout}="bar"] ${list("menuButton")} {
    grid-template-columns: auto;
    grid-template-areas:
      "icon"
      "label";
    place-content: center;
    place-items: center;
    row-gap: 2px;
    min-width: 48px;
    min-height: ${uiTokens.control.large};
    padding: 4px 2px;
  }
  ${list("root")}[${layout}="bar"] ${list("menuLabel")} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.micro};
    line-height: ${uiTokens.type.line.micro};
    white-space: nowrap;
    overflow-wrap: normal;
  }
  ${list("root")}[${layout}="bar"] ${list("menuButton")}:is([aria-current="page"], [aria-current="location"], [aria-current="true"]) ${list("menuLabel")} {
    color: ${uiTokens.ink.primary};
  }
`;
