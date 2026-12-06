import { css, parts } from "meowcss/meowjsx";
import type { ScrollArea } from "../../components/scroll-area";
import { uiTokens } from "../tokens";

const part = parts<typeof ScrollArea>("scroll-area");
export const scrollAreaStyles = css`
  ${part.root} {
    --scroll-area-gutter: 12px;
    --scroll-area-overflow-x-start: 0px;
    --scroll-area-overflow-x-end: 0px;
    --scroll-area-overflow-y-start: 0px;
    --scroll-area-overflow-y-end: 0px;
    --scroll-area-progress-x: 0;
    --scroll-area-progress-y: 0;
    position: relative;
    min-width: 0;
    min-height: 0;
  }
  ${part.viewport} {
    --scroll-area-overflow-x-start: inherit;
    --scroll-area-overflow-x-end: inherit;
    --scroll-area-overflow-y-start: inherit;
    --scroll-area-overflow-y-end: inherit;
    --scroll-area-progress-x: inherit;
    --scroll-area-progress-y: inherit;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    overflow: auto;
  }
  ${part.content} {
    min-width: 0;
  }
  :where(${part.root}[data-scrollable-y]) > ${part.viewport} > ${part.content} {
    box-sizing: border-box;
    padding-inline-end: var(--scroll-area-gutter, 12px);
  }
  ${part.scrollbar} {
    position: absolute;
    display: flex;
    direction: ltr;
    padding: 2px;
    touch-action: none;
    user-select: none;
    opacity: 0;
    pointer-events: none;
  }
  ${part.scrollbar}[data-visible] {
    opacity: 1;
    pointer-events: auto;
  }
  ${part.scrollbar}[data-orientation="vertical"] {
    top: 0;
    right: 0;
    bottom: 0;
    width: 10px;
  }
  ${part.scrollbar}[data-orientation="horizontal"] {
    left: 0;
    right: 0;
    bottom: 0;
    height: 10px;
  }
  ${part.thumb} {
    position: relative;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.ink.tertiary};
    opacity: 0.55;
  }
  ${part.scrollbar}[data-orientation="vertical"] ${part.thumb} {
    width: 100%;
  }
  ${part.scrollbar}[data-orientation="horizontal"] ${part.thumb} {
    height: 100%;
  }
  ${part.corner} {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 10px;
    height: 10px;
  }
`;
