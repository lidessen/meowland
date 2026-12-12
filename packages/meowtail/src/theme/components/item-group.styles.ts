import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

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
  ${group} > :is(button, a)${itemPartRefs.root}:focus-visible {
    ${ui.focus.inset}
  }
  @media (hover: hover) {
    ${group} > ${itemPartRefs.root}[data-closed]:not([data-selected], [data-current], :disabled) > ${itemPartRefs.line}:hover {
      background: ${uiTokens.state.hover};
    }
  }
`;
