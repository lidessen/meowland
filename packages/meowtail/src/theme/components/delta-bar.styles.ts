import { css, parts } from "meowcss/meowjsx";
import type { DeltaBar } from "../../components/delta-bar";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

const deltaBar = parts<typeof DeltaBar>("delta-bar");

export const deltaBarStyles = css`
  ${deltaBar.root} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  ${deltaBar.track} {
    position: relative;
    block-size: 6px;
    background: ${uiTokens.surface.fill};
  }
  ${deltaBar.track}::after {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(50% - ${uiTokens.line.width} / 2);
    inline-size: ${uiTokens.line.width};
    background: ${uiTokens.ink.tertiary};
  }
  ${deltaBar.fill} {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 50%;
    inline-size: var(--delta-bar-width);
    background: ${uiTokens.ink.secondary};
  }
  ${deltaBar.fill}[data-negative] {
    inset-inline-start: auto;
    inset-inline-end: 50%;
  }
  ${deltaBar.value} {
    ${ui.text.caption}
    min-width: 0;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }
`;
