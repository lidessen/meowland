import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Drawer } from "../../components/drawer";
import type { PageFrame } from "../../components/page-frame";
const drawerPartRefs = parts<typeof Drawer>("drawer");
const pageFramePartRefs = parts<typeof PageFrame>("page-frame");

/** The native modal is the edge panel; its backdrop covers the remaining viewport. */
export const drawerStyles = css`
  ${drawerPartRefs.content} {
    position: fixed;
    inset: 0 auto 0 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-sizing: border-box;
    width: min(300px, 86vw);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    --host-inset-block: ${uiTokens.space.panel};
    --host-inset-inline: ${uiTokens.space.panel};
    padding: max(var(--host-inset-block), env(safe-area-inset-top)) var(--host-inset-inline)
      max(var(--host-inset-block), env(safe-area-inset-bottom));
    overflow: hidden;
    border: 0;
    border-radius: 0;
    background: ${uiTokens.surface.canvas};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.sheet};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${drawerPartRefs.content} > ${pageFramePartRefs.root} {
    flex: 1;
  }
  /* A drawer kept mounted while closed must not paint over the page. */
  ${drawerPartRefs.content}:not([open]) {
    display: none;
  }
  ${drawerPartRefs.content}[open] {
    animation: ui-drawer-enter ${uiTokens.motion.draw} ${uiTokens.motion.enter};
  }
  ${drawerPartRefs.content}::backdrop {
    background: ${uiTokens.surface.scrim};
  }
  @keyframes ui-drawer-enter {
    from {
      transform: translateX(-100%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${drawerPartRefs.content}[open] {
      animation: none;
    }
  }
  @media (forced-colors: active) {
    ${drawerPartRefs.content} {
      border: 1px solid CanvasText;
    }
  }
`;
