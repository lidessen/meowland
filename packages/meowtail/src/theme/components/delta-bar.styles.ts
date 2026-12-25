import { css, parts } from "meowcss/meowjsx";
import type { DeltaBar } from "../../components/delta-bar";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

const deltaBar = parts<typeof DeltaBar>("delta-bar");

export const deltaBarStyles = css`
  ${deltaBar.root} {
    display: block;
    /* Give shrink-to-fit cells the same preferred width for every value. */
    container-type: inline-size;
    contain-intrinsic-inline-size: 14rem;
    min-width: 0;
  }
  ${deltaBar.root} > span {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: calc(${uiTokens.space.group} / 2);
    min-width: 0;
  }
  @container (min-width: 12rem) {
    ${deltaBar.root} > span {
      /* Fixed value column keeps track width and zero point aligned across rows. */
      grid-template-columns: minmax(0, 1fr) 6.5rem;
      gap: ${uiTokens.space.group};
      align-items: center;
    }
  }
  ${deltaBar.track} {
    position: relative;
    block-size: 8px;
    background: ${uiTokens.surface.fill};
  }
  ${deltaBar.track}::after {
    content: "";
    position: absolute;
    inset-block: -2px;
    inset-inline-start: calc(50% - ${uiTokens.line.width} / 2);
    inline-size: ${uiTokens.line.width};
    background: ${uiTokens.ink.tertiary};
  }
  ${deltaBar.root}[data-delta-status="missing"] ${deltaBar.track}::after {
    content: none;
  }
  ${deltaBar.fill} {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 50%;
    inline-size: var(--delta-bar-width);
    background: ${uiTokens.accent.base};
  }
  ${deltaBar.fill}[data-negative] {
    inset-inline-start: auto;
    inset-inline-end: 50%;
  }
  ${deltaBar.value} {
    ${ui.text.body}
    min-width: 0;
    overflow-wrap: anywhere;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  ${deltaBar.root}:is([data-delta-status="missing"], [data-delta-status="invalid"]) ${deltaBar.value} {
    color: ${uiTokens.ink.secondary};
  }
  /* A table column owns its width, so the shrink-to-fit fallback does not
     force a minimum column width in the content-aware table layout. */
  [data-slot="table"]:not([data-narrow="true"]) [data-slot="table-cell"] ${deltaBar.root} {
    contain-intrinsic-inline-size: 0;
  }
`;
