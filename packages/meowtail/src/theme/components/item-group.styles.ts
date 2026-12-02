import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Item } from "../../components/item";
import type { ItemGroup } from "../../components/item-group";
const itemGroupPartRefs = parts<typeof ItemGroup>("item-group");
const itemPartRefs = parts<typeof Item>("item");
const group = itemGroupPartRefs.root;

export const itemGroupStyles = css`
  ${group} {
    display: grid;
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
  }
  ${group} > ${itemPartRefs.root} {
    border-radius: 0;
  }
  ${group} > ${itemPartRefs.root} + ${itemPartRefs.root} {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  @media (hover: hover) {
    ${group} > ${itemPartRefs.root}[data-closed] > ${itemPartRefs.line}:hover {
      background: ${uiTokens.state.hover};
    }
  }
`;
