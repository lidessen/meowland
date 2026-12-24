import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Accordion } from "../../components/accordion";
import { ui } from "../utilities";
const accordionPartRefs = parts<typeof Accordion>("accordion");
const root = accordionPartRefs.root;
const item = accordionPartRefs.item;
const { trigger, indicator, content } = accordionPartRefs;

export const accordionStyles = css`
  ${root} {
    display: grid;
    min-width: 0;
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
    color: ${uiTokens.ink.primary};
  }
  ${item} + ${item} {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  ${item} {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: ${uiTokens.type.body};
  }
  ${trigger} {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    gap: ${uiTokens.space.group};
    list-style: none;
    cursor: pointer;
    /* A card-level header: the large control height, the compact inline inset. */
    min-height: ${uiTokens.control.large};
    padding: 10px ${uiTokens.space.insetInline};
    font-weight: ${uiTokens.type.weight.medium};
    color: ${uiTokens.ink.primary};
    border-radius: 0;
    transition:
      color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${trigger}::-webkit-details-marker {
    display: none;
  }
  ${trigger}:focus-visible {
    ${ui.focus.inset}
  }
  ${trigger}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: default;
  }
  ${indicator} {
    flex: none;
    display: inline-flex;
    color: ${uiTokens.ink.secondary};
    transition: transform ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${indicator}:dir(rtl) {
    transform: rotate(180deg);
  }
  ${indicator} > svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  ${item}[data-open] > ${trigger} > ${indicator} {
    transform: rotate(90deg);
  }
  @media (hover: hover) {
    ${trigger}:hover:not([aria-disabled="true"]) {
      background: ${uiTokens.state.hover};
      color: ${uiTokens.ink.primary};
    }
  }
  ${content} {
    padding: 0 ${uiTokens.space.insetInline} ${uiTokens.space.insetInline} 38px;
    color: ${uiTokens.ink.secondary};
    line-height: ${uiTokens.type.leading};
  }
  ${content} > :first-child {
    margin-block-start: 0;
  }
  ${content} > :last-child {
    margin-block-end: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    ${trigger}, ${indicator} {
      transition: none;
    }
  }
`;
