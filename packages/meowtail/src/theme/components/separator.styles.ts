import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Separator } from "../../components/separator";
const separatorPartRefs = parts<typeof Separator>("separator");
export const separatorStyles = css`
  ${separatorPartRefs.root} {
    flex-shrink: 0;
    width: 100%;
    height: ${uiTokens.line.width};
    align-self: stretch;
    border: 0;
    background: ${uiTokens.line.edge};
  }
  :where(${separatorPartRefs.root}[aria-orientation="vertical"]) {
    width: ${uiTokens.line.width};
    height: auto;
    align-self: stretch;
  }
`;
