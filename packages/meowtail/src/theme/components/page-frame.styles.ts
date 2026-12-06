import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";

import type { PageFrame } from "../../components/page-frame";
import { pageFrameOptions } from "../../components/page-frame.options";
const pageFramePartRefs = parts<typeof PageFrame>("page-frame");
export const pageFrameStyles = css`
  ${pageFramePartRefs.root} {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: ${uiTokens.space.section};
    width: 100%;
    max-width: calc(${uiTokens.layout.containerPage} + ${uiTokens.space.pageInline} * 2);
    height: 100%;
    min-width: 0;
    min-height: 0;
    margin-inline: auto;
    padding: ${uiTokens.space.pageBlock} ${uiTokens.space.pageInline};
    overflow: hidden;
  }
  :where(${pageFramePartRefs.toolbar}, ${pageFramePartRefs.header}, ${pageFramePartRefs.notice}, ${pageFramePartRefs.footer}) {
    min-width: 0;
    flex: 0 0 auto;
    max-height: none;
    overflow: visible;
  }
  ${pageFramePartRefs.body} {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="workspace"] > ${pageFramePartRefs.notice} {
    padding: 8px 12px 0;
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="workspace"] > ${pageFramePartRefs.footer} {
    padding: 8px 12px max(8px, env(safe-area-inset-bottom));
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("scrollOwner")}="content"] >
  ${pageFramePartRefs.body} > * {
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("scrollOwner")}="layout"] >
  ${pageFramePartRefs.body} {
    display: block;
    overflow: auto;
    overscroll-behavior: contain;
  }
  /* A workspace (Dialog, Drawer) keeps its header while the body scrolls under it. The header's
     edge appears over the first group step of scroll; a body that fits, or a browser without scroll
     timelines, shows none. Focus scrolling stops short of the edge so focus ink stays visible. */
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="workspace"][${pageFrameOptions.attribute("scrollOwner")}="layout"]:has(> ${pageFramePartRefs.header}) {
    timeline-scope: --ui-frame-body;
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="workspace"][${pageFrameOptions.attribute("scrollOwner")}="layout"] >
  ${pageFramePartRefs.header} + ${pageFramePartRefs.body} {
    scroll-timeline: --ui-frame-body block;
    scroll-padding-block: ${uiTokens.space.group};
  }
  @supports (animation-timeline: scroll()) {
    ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="workspace"][${pageFrameOptions.attribute("scrollOwner")}="layout"] >
    ${pageFramePartRefs.header}:has(+ ${pageFramePartRefs.body}) {
      animation: ui-frame-header-edge linear both;
      animation-timeline: --ui-frame-body;
      animation-range: 0 ${uiTokens.space.group};
    }
  }
  @keyframes ui-frame-header-edge {
    from {
      box-shadow: inset 0 calc(-1 * ${uiTokens.line.width}) 0 transparent;
    }
    to {
      box-shadow: inset 0 calc(-1 * ${uiTokens.line.width}) 0 ${uiTokens.line.divider};
    }
  }
  /* A page body scrolls under its header and starts at the header's edge. A
     classic scrollbar reserves its gutter on the end side only, so the body
     does not jump when it starts to scroll and its first column stays on the
     header's start edge. Reserving both gutters would keep the center line
     exact but move every page's content one gutter in from the header. */
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="page"][${pageFrameOptions.attribute("scrollOwner")}="layout"] >
  ${pageFramePartRefs.body} {
    scrollbar-gutter: stable;
  }
  @media (max-width: 768px) {
    ${pageFramePartRefs.root} {
      padding: ${uiTokens.space.pageBlockCompact} ${uiTokens.space.pageInlineCompact};
    }
  }
  ${pageFramePartRefs.root} {
    ${pageFrameOptions.when({ variant: "workspace" })} {
      max-width: none;
      padding: 0;
      gap: 0;
      overflow: visible;
    }
  }
  /* Inset: the frame is canvas and the body is one raised panel inset from it, with the header,
     toolbar, notice and footer on the canvas around it. A sidebar beside the frame stays on the
     canvas too. */
  ${pageFramePartRefs.root} {
    ${pageFrameOptions.when({ variant: "inset" })} {
      max-width: none;
      gap: ${uiTokens.space.group};
      padding: ${uiTokens.space.group};
      background: ${uiTokens.surface.canvas};
    }
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"] > ${pageFramePartRefs.body} {
    box-sizing: border-box;
    border: ${uiTokens.line.raisedWidth} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.panel};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"][${pageFrameOptions.attribute("scrollOwner")}="layout"] >
  ${pageFramePartRefs.body} {
    scrollbar-gutter: stable;
  }
  /* Header in the panel: the header becomes the panel's top edge and the body its lower part, so
     the two read as one surface with a hairline between them. */
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"][${pageFrameOptions.attribute("headerPlacement")}="panel"] > ${pageFramePartRefs.header} {
    box-sizing: border-box;
    padding-inline: ${uiTokens.space.group};
    border: ${uiTokens.line.raisedWidth} solid ${uiTokens.line.edge};
    border-bottom-color: ${uiTokens.line.divider};
    border-radius: ${uiTokens.radius.panel} ${uiTokens.radius.panel} 0 0;
    background: ${uiTokens.surface.raised};
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"][${pageFrameOptions.attribute("headerPlacement")}="panel"] > ${pageFramePartRefs.header} + ${pageFramePartRefs.body} {
    margin-top: calc(-1 * ${uiTokens.space.group});
    border-top: 0;
    border-radius: 0 0 ${uiTokens.radius.panel} ${uiTokens.radius.panel};
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"][${pageFrameOptions.attribute("bodyInset")}="panel"] > ${pageFramePartRefs.body} {
    padding: ${uiTokens.space.panel};
  }
  ${pageFramePartRefs.root}[${pageFrameOptions.attribute("variant")}="inset"] > :where(${pageFramePartRefs.toolbar}, ${pageFramePartRefs.header}, ${pageFramePartRefs.notice}, ${pageFramePartRefs.footer}) {
    padding-inline: ${uiTokens.space.group};
  }
  :where(${pageFramePartRefs.root}) ${pageFramePartRefs.root} {
    height: auto;
    overflow: visible;
    padding: 0;
  }
  :where(${pageFramePartRefs.root}) ${pageFramePartRefs.root} > ${pageFramePartRefs.body} {
    flex: 0 0 auto;
    overflow: visible;
  }
`;
