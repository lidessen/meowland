import { css, parts } from "meowcss/meowjsx";
import type { Drawer } from "../../components/drawer";
import type { PageFrame } from "../../components/page-frame";
import type { Sidebar } from "../../components/sidebar";
import type { SidebarInset, SidebarProvider } from "../../components/sidebar-provider";
import { uiTokens } from "../tokens";
import { sidebarCompactBelow } from "../../components/sidebar-provider.options";
const provider = parts<typeof SidebarProvider>("sidebar-provider");
const inset = parts<typeof SidebarInset>("sidebar-inset");
const sidebar = parts<typeof Sidebar>("sidebar");
const pageFrame = parts<typeof PageFrame>("page-frame");
const drawer = parts<typeof Drawer>("drawer");

/** Below this width of the provider itself the inline sidebar leaves the layout. */
const compactBelow = sidebarCompactBelow.fallback;

export const sidebarProviderStyles = css`
  /* The provider is the size container: the layout follows its own width, not the viewport, and
     the query hides the inline sidebar before any script runs. */
  ${provider.root} {
    ${sidebarCompactBelow.property}: ${compactBelow}px;
    container: sidebar-provider / inline-size;
    box-sizing: border-box;
    display: flex;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }
  ${provider.root} > ${sidebar.root} {
    flex: 0 0 248px;
    width: 248px;
  }
  ${sidebar.root}[hidden] {
    display: none;
  }
  /* collapsible="icon": the collapsed sidebar is one column of icon targets and its padding. */
  ${provider.root} > ${sidebar.root}[data-collapsible="icon"][data-collapsed] {
    flex: 0 0 calc(${uiTokens.control.regular} + 2 * ${uiTokens.space.group});
    width: calc(${uiTokens.control.regular} + 2 * ${uiTokens.space.group});
  }
  @media (pointer: coarse) {
    ${provider.root} > ${sidebar.root}[data-collapsible="icon"][data-collapsed] {
      flex-basis: calc(${uiTokens.control.large} + 2 * ${uiTokens.space.group});
      width: calc(${uiTokens.control.large} + 2 * ${uiTokens.space.group});
    }
  }
  /* The inset stacks its children so a narrow navigation bar can follow the content. */
  ${inset.root} {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
  }
  ${inset.root} > ${pageFrame.root} {
    flex: 1 1 0;
    min-height: 0;
  }
  @container sidebar-provider (width < ${compactBelow}px) {
    ${provider.root} > ${sidebar.root} {
      display: none;
    }
  }
  /* In the drawer the one sidebar fills the dialog, as it did when a second copy was mounted. */
  ${drawer.content} > ${sidebar.root} {
    flex: 1 1 auto;
    min-height: 0;
    width: auto;
    padding: 0;
  }
`;
