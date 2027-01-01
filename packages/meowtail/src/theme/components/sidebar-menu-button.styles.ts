import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { SidebarMenuButton } from "../../components/sidebar-menu-button";
import { ui } from "../utilities";
const sidebarMenuButtonPartRefs = parts<typeof SidebarMenuButton>("sidebar-menu-button");
export const sidebarMenuButtonStyles = css`
  :where(${sidebarMenuButtonPartRefs.root}) {
    box-sizing: border-box;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  :where(${sidebarMenuButtonPartRefs.root}):focus-visible {
    ${ui.focus.inset}
  }
  ${sidebarMenuButtonPartRefs.root} {
    display: flex;
    width: 100%;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-height: ${uiTokens.control.regular};
    padding: 6px 12px;
    border: 0;
    border-radius: ${uiTokens.radius.lg};
    color: ${uiTokens.ink.primary};
    background: transparent;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  :where(${sidebarMenuButtonPartRefs.root}:is([aria-current="page"], [aria-current="location"], [aria-current="true"])) {
    color: ${uiTokens.ink.primary};
    background: ${uiTokens.accent.selected};
    font-weight: ${uiTokens.type.weight.medium};
  }
  @media (hover: hover) {
    ${sidebarMenuButtonPartRefs.root}:hover:not(:disabled):not([aria-disabled="true"]):not(:is([aria-current="page"], [aria-current="location"], [aria-current="true"])) {
      background: ${uiTokens.state.hover};
    }
  }
  ${sidebarMenuButtonPartRefs.root}:is(:disabled, [aria-disabled="true"]) {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
  }
  ${sidebarMenuButtonPartRefs.icon} {
    display: inline-flex;
    width: ${uiTokens.icon.size};
    flex-shrink: 0;
  }
  ${sidebarMenuButtonPartRefs.icon} svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  ${sidebarMenuButtonPartRefs.badge} {
    margin-inline-start: auto;
    flex-shrink: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }
  ${sidebarMenuButtonPartRefs.label} {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  @media (pointer: coarse) {
    ${sidebarMenuButtonPartRefs.root} {
      min-height: 44px;
    }
  }
`;
