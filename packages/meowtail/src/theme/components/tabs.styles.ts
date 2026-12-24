import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Tabs } from "../../components/tabs";
import { ui } from "../utilities";
const tabsPartRefs = parts<typeof Tabs>("tabs");
export const tabsStyles = css`
  ${tabsPartRefs.root} {
    min-width: 0;
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
  }
  ${tabsPartRefs.list} {
    --tabs-edge-color: ${uiTokens.accent.base};
    --tabs-edge-size: 2px;
    position: relative;
    display: flex;
    /* Navigation tabs sit open on a shared baseline. */
    width: fit-content;
    max-width: 100%;
    box-sizing: border-box;
    padding: 0;
    overflow: auto;
    border-block-end: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    background: transparent;
  }
  ${tabsPartRefs.list}[data-orientation="vertical"] {
    flex-direction: column;
    border-block-end: 0;
    border-inline-start: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  ${tabsPartRefs.indicator} {
    position: absolute;
    z-index: 1;
    top: 0;
    left: 0;
    width: var(--tabs-indicator-width);
    height: var(--tabs-edge-size);
    border-radius: ${uiTokens.radius.full};
    background: var(--tabs-edge-color);
    transform: translate(
      var(--tabs-indicator-x),
      calc(var(--tabs-indicator-y) + var(--tabs-indicator-height) - var(--tabs-edge-size))
    );
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
    pointer-events: none;
  }
  ${tabsPartRefs.list}[data-orientation="vertical"] > ${tabsPartRefs.indicator} {
    width: var(--tabs-edge-size);
    height: var(--tabs-indicator-height);
    transform: translate(var(--tabs-indicator-x), var(--tabs-indicator-y));
  }
  ${tabsPartRefs.list}[data-orientation="vertical"]:dir(rtl) > ${tabsPartRefs.indicator} {
    transform: translate(
      calc(var(--tabs-indicator-x) + var(--tabs-indicator-width) - var(--tabs-edge-size)),
      var(--tabs-indicator-y)
    );
  }
  ${tabsPartRefs.indicator}:not([data-measured]),
  ${tabsPartRefs.indicator}[hidden] {
    display: none;
  }
  ${tabsPartRefs.tab} {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex: 0 0 auto;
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
    cursor: pointer;
    transition:
      color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${tabsPartRefs.tab}[aria-selected="true"] {
    color: ${uiTokens.ink.primary};
  }
  ${tabsPartRefs.tab}[aria-selected="true"]::after {
    content: "";
    position: absolute;
    inset: auto 0 0;
    height: var(--tabs-edge-size);
    border-radius: ${uiTokens.radius.full};
    background: var(--tabs-edge-color);
    pointer-events: none;
  }
  ${tabsPartRefs.list}[data-orientation="vertical"] ${tabsPartRefs.tab}[aria-selected="true"]::after {
    inset-block: 0;
    inset-inline: 0 auto;
    width: var(--tabs-edge-size);
    height: auto;
  }
  ${tabsPartRefs.list}:has(> ${tabsPartRefs.indicator}[data-measured]:not([hidden])) ${tabsPartRefs.tab}[aria-selected="true"]::after {
    content: none;
  }
  @media (hover: hover) {
    ${tabsPartRefs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
      color: ${uiTokens.ink.primary};
      box-shadow: inset 0 -1px 0 ${uiTokens.line.controlHover};
    }
    ${tabsPartRefs.list}[data-orientation="vertical"] > ${tabsPartRefs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
      box-shadow: inset 1px 0 0 ${uiTokens.line.controlHover};
    }
    ${tabsPartRefs.list}[data-orientation="vertical"]:dir(rtl) > ${tabsPartRefs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
      box-shadow: inset -1px 0 0 ${uiTokens.line.controlHover};
    }
  }
  ${tabsPartRefs.tab}:active:not(:disabled, [aria-disabled="true"]) {
    background: ${uiTokens.state.hover};
  }
  ${tabsPartRefs.tab}:is(:disabled, [aria-disabled="true"]) {
    color: ${uiTokens.ink.tertiary};
    opacity: 0.6;
    cursor: not-allowed;
  }
  ${tabsPartRefs.tab}:focus-visible,
  ${tabsPartRefs.panel}:focus-visible {
    ${ui.focus.inset}
  }
  ${tabsPartRefs.tab}:focus-visible {
    outline-offset: calc(-2px - var(--tabs-edge-size));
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
      min-width: 44px;
      min-height: 44px;
    }
  }
  @media (forced-colors: active) {
    ${tabsPartRefs.list} {
      --tabs-edge-color: Highlight;
    }
    ${tabsPartRefs.indicator},
    ${tabsPartRefs.tab}[aria-selected="true"]::after {
      forced-color-adjust: none;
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
