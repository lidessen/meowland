import { css, parts } from "meowcss/meowjsx";

import { selectorForPart } from "../selectors";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";
import type { Menu } from "../../components/menu";

const menuPartRefs = parts<typeof Menu>("menu");
const root = selectorForPart(menuPartRefs.root);
const item = selectorForPart(menuPartRefs.item);
const icon = selectorForPart(menuPartRefs.icon);
const group = selectorForPart(menuPartRefs.group);
const branch = selectorForPart(menuPartRefs.branch);
const shortcut = selectorForPart(menuPartRefs.shortcut);
const visibleItem = `${item}:not([hidden])`;
const visibleIcon = `${icon}:not([hidden])`;
const customChevron = ':is([data-icon="chevron-right"], [data-icon="chevron-left"])';
const submenuTrigger = `${item}[aria-haspopup="menu"]`;
const submenuArrow = `${submenuTrigger}:not(:has(> ${customChevron}, :not(${icon}) > ${customChevron}))`;
const openSubmenu = `${submenuTrigger}:is([data-open], [aria-expanded="true"])`;
const enabled = ':not(:disabled, [aria-disabled="true"])';
const disabled = ':is(:disabled, [aria-disabled="true"])';

export const menuStyles = css`
  ${menuPartRefs.branch} {
    min-width: 0;
  }
  ${menuPartRefs.content} {
    --menu-icon-inset: 0px;
    width: max-content;
    margin: 0;
    padding: 6px;
    border: 1px solid ${uiTokens.line.divider};
    border-radius: ${uiTokens.radius.lg};
    background: ${uiTokens.surface.overlay};
    box-shadow: ${uiTokens.shadow.float};
    min-width: 144px;
    max-width: min(360px, 100%);
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    color: ${uiTokens.ink.primary};
  }
  /* Reserve a leading icon column only for the current menu level, never leaking into nested popups. */
  ${menuPartRefs.content}:has(
    > ${visibleItem} > ${visibleIcon},
    > ${group} > ${visibleItem} > ${visibleIcon},
    > ${branch} > ${root} > ${visibleItem} > ${visibleIcon},
    > ${group} > ${branch} > ${root} > ${visibleItem} > ${visibleIcon}
  ) {
    --menu-icon-inset: calc(${uiTokens.icon.size} + ${uiTokens.space.group});
  }
  ${menuPartRefs.item} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    width: 100%;
    min-height: 32px;
    padding: 6px 10px;
    border: 0;
    /* Concentric with the panel: card radius minus the panel's 6px inset. */
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${menuPartRefs.item}:not(:has(> ${visibleIcon})) {
    padding-inline-start: calc(10px + var(--menu-icon-inset));
  }
  /* Subtle path feedback on a parent trigger while its submenu stays open. */
  ${openSubmenu}${enabled}:not(:focus-visible) {
    background: ${uiTokens.state.hover};
  }
  /* Keyboard-active row stays clearly distinct from hover and an open parent path. */
  ${menuPartRefs.item}:focus-visible${enabled} {
    background: ${uiTokens.state.active};
    ${ui.focus.inset}
  }
  ${menuPartRefs.item}${disabled} {
    opacity: 0.4;
    cursor: not-allowed;
  }
  ${menuPartRefs.item}[data-danger="true"] {
    color: ${uiTokens.status.danger};
  }
  ${menuPartRefs.item}[data-danger="true"]:focus-visible${enabled} {
    background: color-mix(in srgb, ${uiTokens.status.danger} 14%, transparent);
  }
  /* Trailing chevron on real submenu triggers only; mirrors in RTL and skips custom chevrons. */
  ${submenuArrow}::after {
    content: "";
    flex: none;
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
    margin-inline-start: auto;
    background-color: ${uiTokens.ink.tertiary};
    mask: ${uiTokens.glyph.chevron} center / ${uiTokens.icon.small} ${uiTokens.icon.small} no-repeat;
    transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${submenuArrow}:has(> ${shortcut})::after {
    margin-inline-start: 0;
  }
  ${submenuArrow}:dir(rtl)::after {
    transform: scaleX(-1);
  }
  ${submenuArrow}:is([data-open], [aria-expanded="true"])${enabled}::after {
    background-color: ${uiTokens.ink.secondary};
  }
  ${submenuArrow}:focus-visible${enabled}::after {
    background-color: ${uiTokens.ink.primary};
  }
  ${menuPartRefs.label} {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${menuPartRefs.icon} {
    display: flex;
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
    flex: none;
    color: ${uiTokens.ink.secondary};
  }
  ${menuPartRefs.icon} svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  ${menuPartRefs.shortcut} {
    flex: none;
    margin-inline-start: auto;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.micro};
    line-height: ${uiTokens.type.line.micro};
    white-space: nowrap;
  }
  ${menuPartRefs.heading} {
    padding: 8px 10px 4px;
    font-size: ${uiTokens.type.micro};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.micro};
    letter-spacing: ${uiTokens.type.trackingCaps};
    text-transform: uppercase;
    color: ${uiTokens.ink.tertiary};
  }
  /* Separators run to the panel edges, so groups read as bands. */
  ${menuPartRefs.separator} {
    height: 0.5px;
    background: ${uiTokens.line.divider};
    margin: 4px -6px;
  }
  @media (hover: hover) {
    ${menuPartRefs.item}:hover${enabled}:not(:focus-visible) {
      background: ${uiTokens.state.hover};
    }
    ${menuPartRefs.item}:focus-visible:hover${enabled}:not([data-danger="true"]) {
      background: color-mix(in srgb, ${uiTokens.state.active}, ${uiTokens.ink.primary} 4%);
    }
    ${submenuArrow}:hover${enabled}:not(:focus-visible)::after {
      background-color: ${uiTokens.ink.secondary};
    }
    ${menuPartRefs.item}[data-danger="true"]:hover${enabled}:not(:focus-visible) {
      background: color-mix(in srgb, ${uiTokens.status.danger} 10%, transparent);
    }
  }
  @media (forced-colors: active) {
    ${submenuArrow}::after,
    ${submenuArrow}${enabled}:is([data-open], [aria-expanded="true"], :focus-visible, :hover)::after {
      background-color: CanvasText;
    }
    ${submenuArrow}${disabled}::after {
      background-color: GrayText;
    }
    ${menuPartRefs.item}${disabled} {
      opacity: 1;
      color: GrayText;
    }
    ${openSubmenu}${enabled}:not(:focus-visible) {
      outline: 1px solid CanvasText;
      outline-offset: -1px;
    }
    ${menuPartRefs.item}:focus-visible${enabled} {
      outline-color: Highlight;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${menuPartRefs.item},
    ${submenuArrow}::after {
      transition: none;
    }
  }
`;
