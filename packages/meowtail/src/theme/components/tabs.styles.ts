import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Tabs } from "../../components/tabs";
import { tabsCount, tabsIndex } from "../../components/tabs.options";
import { ui } from "../utilities";
const tabsPartRefs = parts<typeof Tabs>("tabs");
export const tabsStyles = css`
  ${tabsPartRefs.root} {
    min-width: 0;
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
  }
  ${tabsPartRefs.list} {
    position: relative;
    display: grid;
    grid-template-columns: repeat(${tabsCount}, minmax(0, 1fr));
    /* Navigation tabs sit open on a shared baseline rather than inside a boxed track. */
    width: fit-content;
    max-width: 100%;
    padding: 0;
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    background: transparent;
  }
  ${tabsPartRefs.indicator} {
    position: absolute;
    z-index: 1;
    inset-block: auto calc(-1 * ${uiTokens.line.width});
    inset-inline-start: 0;
    width: calc(100% / ${tabsCount});
    height: 2px;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.accent.base};
    transform: translateX(calc(${tabsIndex} * 100%));
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
    pointer-events: none;
  }
  ${tabsPartRefs.indicator}:dir(rtl) {
    transform: translateX(calc(${tabsIndex} * -100%));
  }
  ${tabsPartRefs.list}[data-orientation="vertical"] {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: repeat(${tabsCount}, minmax(0, 1fr));
    border-bottom: 0;
    border-inline-start: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  ${tabsPartRefs.list}[data-orientation="vertical"] > ${tabsPartRefs.indicator} {
    inset-inline: calc(-1 * ${uiTokens.line.width}) auto;
    inset-block: 0 auto;
    width: 2px;
    height: calc(100% / ${tabsCount});
    transform: translateY(calc(${tabsIndex} * 100%));
  }
  ${tabsPartRefs.indicator}[hidden] {
    display: none;
  }
  ${tabsPartRefs.tab} {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    box-sizing: border-box;
    min-height: ${uiTokens.control.regular};
    padding: 0 14px;
    border: 0;
    border-radius: ${uiTokens.radius.controlSmall};
    background: transparent;
    color: ${uiTokens.ink.secondary};
    font: inherit;
    font-weight: ${uiTokens.type.weight.regular};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition:
      color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${tabsPartRefs.tab}[aria-selected="true"] {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.semibold};
  }
  @media (hover: hover) {
    ${tabsPartRefs.tab}:hover:not(:disabled, [aria-selected="true"]) {
      color: ${uiTokens.ink.primary};
      box-shadow: inset 0 -1px 0 ${uiTokens.line.controlHover};
    }
    ${tabsPartRefs.list}[data-orientation="vertical"] > ${tabsPartRefs.tab}:hover:not(:disabled, [aria-selected="true"]) {
      box-shadow: inset 1px 0 0 ${uiTokens.line.controlHover};
    }
    ${tabsPartRefs.list}[data-orientation="vertical"]:dir(rtl) > ${tabsPartRefs.tab}:hover:not(:disabled, [aria-selected="true"]) {
      box-shadow: inset -1px 0 0 ${uiTokens.line.controlHover};
    }
  }
  ${tabsPartRefs.tab}:active:not(:disabled) {
    background: ${uiTokens.state.hover};
  }
  ${tabsPartRefs.tab}:disabled {
    color: ${uiTokens.ink.tertiary};
    opacity: 0.6;
    cursor: not-allowed;
  }
  ${tabsPartRefs.tab}:focus-visible,
  ${tabsPartRefs.panel}:focus-visible {
    ${ui.focus.inset}
  }
  ${tabsPartRefs.tab}:focus-visible {
    outline-offset: -2px;
  }
  ${tabsPartRefs.panel} {
    --host-inset-block: ${uiTokens.space.section};
    --host-inset-inline: 0;
    padding: var(--host-inset-block) var(--host-inset-inline);
    overflow-wrap: anywhere;
  }
  ${tabsPartRefs.panel}[hidden] {
    display: none;
  }
  @media (pointer: coarse) {
    ${tabsPartRefs.tab} {
      min-height: 44px;
    }
  }
  @media (forced-colors: active) {
    ${tabsPartRefs.indicator} {
      background: Highlight;
    }
    ${tabsPartRefs.tab}[aria-selected="true"] {
      color: Highlight;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :where(${tabsPartRefs.indicator}, ${tabsPartRefs.tab}) {
      transition: none;
    }
  }
`;
