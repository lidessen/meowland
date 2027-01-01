import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { MetaRow, MetaRowProgress } from "../../components/meta-row";
import { metaRowOptions, metaRowProgressOptions } from "../../components/meta-row.options";
const metaRowPartRefs = parts<typeof MetaRow>("meta-row");
const metaRowProgressPartRefs = parts<typeof MetaRowProgress>("meta-row-progress");
export const metaRowStyles = css`
  ${metaRowPartRefs.root} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    /* Each item carries its separator in a leading gap. The row starts one gap early and clips it,
       so a separator that would lead a wrapped line is cut off instead of dangling. */
    row-gap: ${uiTokens.space.group};
    column-gap: 0;
    margin-inline-start: calc(-2 * ${uiTokens.space.group});
    clip-path: inset(-8px -8px -8px calc(2 * ${uiTokens.space.group}));
    min-width: 0;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
  ${metaRowPartRefs.root}[${metaRowOptions.attribute("align")}="center"] {
    justify-content: center;
  }
  ${metaRowPartRefs.root}:dir(rtl) {
    clip-path: inset(-8px calc(2 * ${uiTokens.space.group}) -8px -8px);
  }
  :is(${metaRowPartRefs.item}, ${metaRowProgressPartRefs.root}) {
    position: relative;
    padding-inline-start: calc(2 * ${uiTokens.space.group});
  }
  ${metaRowPartRefs.item} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  ${metaRowPartRefs.icon} {
    display: inline-flex;
    align-items: center;
    flex: none;
  }
  ${metaRowPartRefs.icon} svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
    flex: none;
  }
  ${metaRowPartRefs.label} {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  ${metaRowPartRefs.separator} {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: calc(2 * ${uiTokens.space.group});
    color: ${uiTokens.line.control};
  }
  ${metaRowPartRefs.separator}::before { content: "·"; }
  :is(${metaRowPartRefs.item}, ${metaRowProgressPartRefs.root}):first-child > ${metaRowPartRefs.separator} {
    display: none;
  }
  ${metaRowProgressPartRefs.root} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  ${metaRowProgressPartRefs.root} > ${metaRowPartRefs.separator} { order: -2; }
  ${metaRowProgressPartRefs.root}::before {
    order: -1;
    content: "";
    width: 14px;
    height: 14px;
    flex: none;
    border-radius: 50%;
    corner-shape: round;
    background: conic-gradient(
      ${uiTokens.ink.tertiary} var(--meta-progress, 0%),
      ${uiTokens.surface.fill} var(--meta-progress, 0%)
    );
    -webkit-mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 3px),
      black calc(100% - 2.5px)
    );
    mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 3px),
      black calc(100% - 2.5px)
    );
  }
  ${metaRowProgressPartRefs.root}[${metaRowProgressOptions.attribute("tone")}="accent"]::before {
    background: conic-gradient(
      ${uiTokens.status.info} var(--meta-progress, 0%),
      ${uiTokens.surface.fill} var(--meta-progress, 0%)
    );
  }
`;
