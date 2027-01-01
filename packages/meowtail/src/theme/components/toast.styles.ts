import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";
import type { Toast, ToastRegion } from "../../components/toast";
const toastPartRefs = parts<typeof Toast>("toast");
const regionPartRefs = parts<typeof ToastRegion>("toast-region");
export const toastStyles = css`
  ${regionPartRefs.root} {
    position: fixed;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    gap: ${uiTokens.space.group};
    max-width: calc(100vw - 32px);
    pointer-events: none;
  }
  ${regionPartRefs.root}[hidden] {
    display: none;
  }
  ${regionPartRefs.root}[data-side="top"] {
    top: ${uiTokens.space.panel};
  }
  ${regionPartRefs.root}[data-side="bottom"] {
    bottom: ${uiTokens.space.panel};
  }
  ${regionPartRefs.root}[data-align="start"] {
    inset-inline-start: ${uiTokens.space.panel};
    align-items: flex-start;
  }
  ${regionPartRefs.root}[data-align="end"] {
    inset-inline-end: ${uiTokens.space.panel};
    align-items: flex-end;
  }
  ${regionPartRefs.root}[data-align="center"] {
    inset-inline-start: 50%;
    transform: translateX(-50%);
    align-items: center;
  }
  ${toastPartRefs.root} {
    display: flex;
    align-items: center;
    gap: 10px;
    width: fit-content;
    max-width: 100%;
    box-sizing: border-box;
    padding: 12px 16px;
    border-radius: ${uiTokens.radius.overlay};
    background: ${uiTokens.inverse.surface};
    color: ${uiTokens.inverse.ink};
    box-shadow: ${uiTokens.shadow.float};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    animation: ui-toast-enter ${uiTokens.motion.draw} ${uiTokens.motion.enter};
    pointer-events: auto;
  }
  /* A toast rises into place once, when the host mounts it. */
  @keyframes ui-toast-enter {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${toastPartRefs.root} {
      animation: none;
    }
  }
  ${toastPartRefs.root}:has(> ${toastPartRefs.title}):has(> ${toastPartRefs.description}) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-auto-columns: auto;
    grid-auto-flow: column;
    column-gap: 10px;
    row-gap: 2px;
  }
  ${toastPartRefs.root}:has(> ${toastPartRefs.title}):has(> ${toastPartRefs.description}) > ${toastPartRefs.title} {
    grid-column: 1;
    grid-row: 1;
  }
  ${toastPartRefs.root}:has(> ${toastPartRefs.title}):has(> ${toastPartRefs.description}) > ${toastPartRefs.description} {
    grid-column: 1;
    grid-row: 2;
  }
  ${toastPartRefs.root}:has(> ${toastPartRefs.title}):has(> ${toastPartRefs.description}) > :is(${toastPartRefs.action}, ${toastPartRefs.close}) {
    grid-row: 1 / span 2;
  }
  ${toastPartRefs.title} {
    font-weight: ${uiTokens.type.weight.semibold};
  }
  :where(${toastPartRefs.title}, ${toastPartRefs.description}) {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  :where(${toastPartRefs.action}, ${toastPartRefs.close}) {
    min-height: 0;
    padding: 0;
    margin-inline: 4px;
    border: 0;
    background: transparent;
    color: ${uiTokens.inverse.action};
    font: inherit;
    text-decoration: none;
    cursor: pointer;
  }
  :where(${toastPartRefs.action}, ${toastPartRefs.close}):hover:not(:disabled) {
    background: transparent;
    opacity: 0.8;
  }
  :is(${toastPartRefs.root}, ${toastPartRefs.action}, ${toastPartRefs.close}):focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;
