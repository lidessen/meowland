import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { IconButton } from "../../components/icon-button";
import type { Toolbar } from "../../components/toolbar";
const iconButtonPartRefs = parts<typeof IconButton>("icon-button");
const toolbarPartRefs = parts<typeof Toolbar>("toolbar");
export const toolbarStyles = css`
  ${toolbarPartRefs.root} {
    display: flex;
    flex-wrap: wrap;
    min-width: 0;
    align-items: center;
    gap: ${uiTokens.space.group};
  }

  :where(${toolbarPartRefs.root}[aria-orientation="vertical"]) {
    flex-direction: column;
    align-items: stretch;
  }

  :where(${toolbarPartRefs.root} > ${iconButtonPartRefs.root}) {
    flex: 0 0 auto;
  }

  ${toolbarPartRefs.group} {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
  }
  ${toolbarPartRefs.separator} {
    flex: 0 0 auto;
    align-self: stretch;
    width: 1px;
    min-height: 20px;
    background: ${uiTokens.line.edge};
  }
  ${toolbarPartRefs.separator}[aria-orientation="horizontal"] {
    width: auto;
    height: 1px;
    min-height: 0;
  }
  @media (pointer: coarse) {
    ${toolbarPartRefs.root}[data-slot] button {
      min-width: 44px;
      min-height: 44px;
    }
  }
`;
