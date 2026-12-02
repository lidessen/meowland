import type { Button } from "../../components/button";
import { buttonOptions } from "../../components/button.options";
import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Toolbar } from "../../components/toolbar";
const buttonPartRefs = parts<typeof Button>("button");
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

  :where(${toolbarPartRefs.root} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]) {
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
