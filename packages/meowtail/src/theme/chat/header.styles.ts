import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { ChatHeader } from "../../chat/header";
const chatHeaderPartRefs = parts<typeof ChatHeader>("chat-header");
export const chatHeaderStyles = css`
  ${chatHeaderPartRefs.root} {
    display: flex;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group} ${uiTokens.space.section};
    align-items: center;
    padding: 10px 28px 10px 20px;
    border-bottom: 1px solid ${uiTokens.line.edge};
  }

  ${chatHeaderPartRefs.identity} {
    min-width: 0;
    flex: 1 1 200px;
    overflow-wrap: anywhere;
  }

  ${chatHeaderPartRefs.controls} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.group};
    margin-inline-start: auto;
    min-width: 0;
    order: 1;
  }

  ${chatHeaderPartRefs.eyebrow} {
    display: block;
    margin-bottom: 4px;
    color: ${uiTokens.ink.tertiary};
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.regular};
  }

  ${chatHeaderPartRefs.title} {
    margin: 0;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.bodyCompact};
  }

  ${chatHeaderPartRefs.description} {
    /* The description sorts after the controls and takes its own row under the title. */
    order: 2;
    flex: 1 1 100%;
    box-sizing: border-box;
    /* The line length stays capped at 560px while the row itself spans the header. */
    padding-inline-end: max(0px, calc(100% - 560px));
    margin: calc(4px - ${uiTokens.space.group}) 0 0;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }

  ${chatHeaderPartRefs.status} {
    white-space: nowrap;
  }

  ${chatHeaderPartRefs.actions} {
    display: flex;
    align-items: center;
  }
`;
