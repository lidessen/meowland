import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";

import type { ChatFrame } from "../../chat/frame";
import type { Message } from "../../chat/message";
import type {
  MessageList,
  MessageListContent,
  MessageListDate,
  MessageListItem,
} from "../../chat/message-list";
const chatFramePartRefs = parts<typeof ChatFrame>("chat-frame");
const messagePartRefs = parts<typeof Message>("message");
const messageListPartRefs = parts<typeof MessageList>("message-list");
const listContent = parts<typeof MessageListContent>("message-list-content").root;
const listDate = parts<typeof MessageListDate>("message-list-date").root;
const listItem = parts<typeof MessageListItem>("message-list-item").root;
/** Space above one list row, declared by the column on that row and read by the item itself. */
const rowPitch = "--chat-row-pitch";

export const chatFrameStyles = css`
  /* The frame supplies a coherent reading surface, not an application viewport. */
  ${chatFramePartRefs.root} {
    ${chatTokens.readingInset.name}: 24px;
    min-width: 0;
    color: ${uiTokens.ink.primary};
    background: ${uiTokens.surface.reading};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }

  /* The list is the container its messages query, so a narrow column drops avatar gutters. */
  ${messageListPartRefs.root} {
    container: message-list / inline-size;
    flex: 1 1 auto;
    display: grid;
    align-content: start;
    gap: ${chatTokens.listGap};
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-gutter: stable both-edges;
    padding: 24px ${chatTokens.readingInset} 24px;
    background: ${uiTokens.surface.reading};
    scroll-padding-block: 18px;
    scrollbar-color: ${uiTokens.line.control} transparent;
    scrollbar-width: thin;
  }

  ${listContent} {
    display: grid;
    align-content: start;
    width: 100%;
    max-width: ${chatTokens.listMaxWidth};
    margin: 0 auto;
  }

  /* Row pitch belongs to the row that follows. The column declares it on each of its own
  children, so a host that mounts rows one at a time may interpose a layout-neutral
  container (display: contents) without hiding the pitch from the item it wraps. */
  ${listContent} > :not(:first-child) {
    ${rowPitch}: ${chatTokens.listGap};
    margin-block-start: var(${rowPitch});
  }

  ${listDate} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.section};
    color: ${uiTokens.ink.secondary};
    min-height: 32px;
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    white-space: nowrap;
    justify-content: center;
    margin-bottom: ${uiTokens.space.section};
  }

  ${listItem} {
    min-width: 0;
    /* The row carries the pitch its column declared, wrapped or not. The first row stays
    flush: the list's own inset is its leading space. */
    margin-block-start: var(${rowPitch}, 0px);
  }

  /* A continued reply is still one answer; it does not start a new turn. Its
  pitch plus the previous row's own action placeholder are the separation, so a
  run of short replies does not stack the old assistant 16px margin on top. */
  ${listItem}[data-chat-continuation="true"] {
    ${rowPitch}: 12px;
  }

  /* Rows reporting the work itself stay attached to the answer they belong to. */
  ${listItem}:has(
  ${messagePartRefs.root}[data-chat-role="tool"]
  ) {
    ${rowPitch}: 6px;
  }

  @media (max-width: 760px) {
    ${chatFramePartRefs.root} {
      ${chatTokens.readingInset.name}: ${uiTokens.space.section};
    }

    ${messageListPartRefs.root} {
      scrollbar-width: none;
      scrollbar-gutter: auto;
      padding: ${uiTokens.space.section} ${chatTokens.readingInset} 24px;
    }

    ${listContent} {
      max-width: 100%;
    }
  }

  @media (max-width: 360px) and (max-height: 700px) {
    ${messageListPartRefs.root} {
      padding: ${uiTokens.space.group} ${uiTokens.space.section} ${uiTokens.space.panel};
    }
  }
  /* Embedded lists already sit inside a padded panel. A ChatFrame instead owns
     the reading surface all the way to both edges. */
  @container conversation (max-width: 480px) {
    ${messageListPartRefs.root} {
      padding-inline: ${uiTokens.space.group};
    }
    ${chatFramePartRefs.root} ${messageListPartRefs.root} {
      padding-inline: ${uiTokens.space.insetInline};
    }
  }
`;
