import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Sidebar } from "../../components/sidebar";
const sidebar = parts<typeof Sidebar>("sidebar");

export const sidebarStyles = css`
  /* The sidebar sits on the canvas: no surface of its own, a scrolling body between a fixed
     header and a footer pinned to the bottom. */
  ${sidebar.root} {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: ${uiTokens.space.group};
    height: 100%;
    min-width: 0;
    min-height: 0;
    padding: ${uiTokens.space.group};
    color: ${uiTokens.ink.primary};
  }
  ${sidebar.header} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-height: ${uiTokens.control.regular};
    padding-inline: 4px;
  }
  ${sidebar.search} {
    padding-bottom: 4px;
  }
  ${sidebar.body} {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  ${sidebar.footer} {
    flex: none;
  }

  /* collapsible="icon": the footer is a row like the header, so an avatar and a name sit side by side. */
  ${sidebar.root}[data-collapsible="icon"] ${sidebar.footer} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-height: ${uiTokens.control.regular};
    padding-inline: 4px;
  }
  /* collapsible="icon", collapsed: the search leaves, and the header and footer keep only their
     leading child, which is the icon or avatar the author put first. */
  ${sidebar.root}[data-collapsible="icon"][data-collapsed] ${sidebar.search} {
    display: none;
  }
  ${sidebar.root}[data-collapsible="icon"][data-collapsed] :is(${sidebar.header}, ${sidebar.footer}) {
    justify-content: center;
    padding-inline: 0;
  }
  ${sidebar.root}[data-collapsible="icon"][data-collapsed] :is(${sidebar.header}, ${sidebar.footer}) > :not(:first-child) {
    display: none;
  }
`;
