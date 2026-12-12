import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import { conversationOptions } from "../../chat/conversation.options";
import { ui } from "../utilities";
import type { Conversation, ConversationLatest } from "../../chat/conversation";
import type { MessageList } from "../../chat/message-list";
const conversationPartRefs = parts<typeof Conversation>("conversation");
const latest = parts<typeof ConversationLatest>("conversation-latest").root;
const messageList = parts<typeof MessageList>("message-list").root;
export const conversationStyles = css`
  /* Inside a flex parent the transcript takes the free space; the viewport's zero basis would
  otherwise collapse a content-sized root. An explicit height stays the basis. */
  ${conversationPartRefs.root} {
    --scroll-area-gutter: ${uiTokens.space.section};
    container: conversation / inline-size;
    flex: 1 1 auto;
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
  }
  /* An auto basis lets a transcript in an unconstrained column take its content height (the page
  scrolls); in a constrained one it still shrinks and scrolls on its own. */
  ${conversationPartRefs.viewport} {
    flex: 1 1 auto;
    width: auto;
    height: auto;
    min-height: 0;
    min-width: 0;
    scrollbar-gutter: stable;
    overscroll-behavior-y: contain;
  }
  ${conversationPartRefs.viewport}:focus-visible {
    ${ui.focus.inset}
  }
  ${conversationPartRefs.content} {
    box-sizing: border-box;
    padding-block-end: ${uiTokens.space.group};
  }
  /* A single message list already reserves both reading edges. Keep the column
     stable when opening a tool makes its viewport scroll for the first time. */
  ${conversationPartRefs.content}:has(> ${messageList}:only-child) {
    padding-inline-end: 0;
  }
  ${conversationPartRefs.content} ${messageList} {
    overflow: visible;
  }
  ${latest} {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    align-self: flex-end;
    justify-self: end;
    width: fit-content;
    min-width: 0;
    max-width: calc(100% - 2 * ${uiTokens.space.section});
    margin: ${uiTokens.space.group} ${uiTokens.space.section};
    white-space: normal;
    overflow-wrap: anywhere;
    min-height: 34px;
    padding: 0 ${uiTokens.control.inset};
    box-sizing: border-box;
    border: 0;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    font: inherit;
    box-shadow: ${uiTokens.shadow.float};
    cursor: pointer;
  }
  /* The owned action floats over the viewport's lower edge, so showing it never resizes the
  transcript. A host's standalone ConversationLatest keeps the normal flow above. */
  ${conversationPartRefs.root} > ${latest} {
    position: absolute;
    inset-block-end: ${uiTokens.space.group};
    inset-inline-start: 50%;
    z-index: 1;
    margin: 0;
    translate: -50% 0;
  }
  ${latest}[hidden] {
    display: none;
  }
  /* Keep the same measured space even when following the tail. Resizing the viewport
     at the follow threshold would feed back into the scroll controller. */
  ${conversationPartRefs.root}[${conversationOptions.attribute("latestPlacement")}="below"] > ${latest} {
    position: static;
    align-self: center;
    translate: none;
    box-shadow: none;
    background: ${uiTokens.surface.fill};
    &[inert] {
      visibility: hidden;
    }
  }
  /* The hover overlay paints on the opaque base, since the owned action floats over text. */
  ${latest}:hover {
    background: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover})
      ${uiTokens.surface.overlay};
  }
  ${latest}:focus-visible {
    ${ui.focus.ring}
  }
  @media (pointer: coarse) {
    ${latest} {
      min-height: ${uiTokens.control.regular};
    }
  }
`;
