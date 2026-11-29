import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { StatGroup } from "../../components/stat-group";
const group = parts<typeof StatGroup>("stat-group");

export const statGroupStyles = css`
  /* One outlined strip; each figure is a cell and hairlines sit between cells. The 1px gap over
     the edge color draws those hairlines in any row count. */
  ${group.root} {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
    gap: ${uiTokens.line.width};
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.line.edge};
  }
  ${group.item} {
    min-width: 0;
    padding: ${uiTokens.space.insetBlock} ${uiTokens.space.insetInline};
    background: ${uiTokens.surface.raised};
  }
`;
