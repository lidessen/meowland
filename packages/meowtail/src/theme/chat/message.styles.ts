import { buttonOptions } from "../../components/button.options";
import { css, parts } from "meowcss/meowjsx";
import { uiTokens, logoTokens } from "../tokens";
import { chatTokens } from "./tokens";
import type { ChatBubble } from "../../chat/bubble";
import type { Message } from "../../chat/message";
import type { MessageActions } from "../../chat/message-actions";
import type { Button } from "../../components/button";
import { chatBubbleOptions } from "../../chat/bubble.options";
import { ui } from "../utilities";
const buttonPartRefs = parts<typeof Button>("button");
const chatBubblePartRefs = parts<typeof ChatBubble>("chat-bubble");
const messageActionsPartRefs = parts<typeof MessageActions>("message-actions");
const messagePartRefs = parts<typeof Message>("message");
export const messageStyles = css`
  ${messagePartRefs.root}[data-chat-role="tool"] {
    width: 100%;
    padding-inline-start: 42px;
  }

  ${messagePartRefs.root} {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
  }

  ${messagePartRefs.root}[data-chat-role="user"] {
    width: fit-content;
    max-width: ${chatTokens.userMaxWidth};
    margin-inline-start: auto;
  }

  ${messagePartRefs.root}[data-chat-role="assistant"] {
    width: 100%;
  }

  ${messagePartRefs.body} {
    min-width: 0;
  }

  /* Avatars belong to the message, aligned with its identity rather than floating
  above the reading column. Keep caller-provided artwork within this slot. */
  ${messagePartRefs.root}:has(> ${messagePartRefs.avatar}) {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    align-items: start;
    column-gap: 14px;
  }

  ${messagePartRefs.avatar} {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    overflow: hidden;
    /* Centered on the author line (or the first line of text when names are hidden). */
    margin-top: -3px;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    /* A raised disc with a hairline ring: an identity mark that holds its shape on any rung. */
    box-sizing: border-box;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.action};
    color: ${uiTokens.ink.primary};
    ${logoTokens.ink.name}: ${uiTokens.ink.primary};
  }

  ${messagePartRefs.avatar} svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }

  ${messagePartRefs.avatar} img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  ${messagePartRefs.root}[data-chat-role="user"]:has(> ${messagePartRefs.avatar}) {
    grid-template-columns: minmax(0, 1fr) 28px;
  }

  ${messagePartRefs.root}[data-chat-role="user"] > ${messagePartRefs.avatar} {
    grid-column: 2;
    grid-row: 1;
  }

  ${messagePartRefs.root}[data-chat-role="user"]:has(> ${messagePartRefs.avatar}) > ${messagePartRefs.body} {
    grid-column: 1;
    grid-row: 1;
  }

  ${messagePartRefs.root}[data-chat-continuation] > ${messagePartRefs.avatar} {
    visibility: hidden;
  }

  ${messagePartRefs.meta} {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: ${uiTokens.space.group};
    min-height: 0;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.meta} {
    justify-content: flex-end;
    grid-column: 2;
    grid-row: 2;
    padding-inline-end: 4px;
  }

  /* Speaker and time are the message's own identity, not hover-only chrome, so a
  reader can tell who said what and when without inspecting a tooltip. */
  ${messagePartRefs.author} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.semibold};
    line-height: ${uiTokens.type.line.caption};
    white-space: nowrap;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.author} {
    color: ${uiTokens.ink.tertiary};
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  ${messagePartRefs.time},
  ${messagePartRefs.status} {
    flex-shrink: 0;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    font-variant-numeric: tabular-nums;
  }

  ${messagePartRefs.status} {
    min-height: 20px;
  }

  ${messagePartRefs.content},
  ${chatBubblePartRefs.root} {
    min-width: 0;
    overflow-wrap: anywhere;
    color: ${uiTokens.ink.primary};
    font-size: ${chatTokens.fontBody};
    line-height: ${chatTokens.leading};
  }

  ${messagePartRefs.content} {
    display: grid;
    /* A wide part (a diff, a long path) scrolls inside itself, never widens the column. */
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.prose};
  }

  ${chatBubblePartRefs.root}:not(:is([${chatBubbleOptions.attribute("variant")}="filled"], [${chatBubbleOptions.attribute("variant")}="auto"][data-chat-role="user"])) {
    padding-block: 0;
  }

  ${chatBubblePartRefs.root}:is([${chatBubbleOptions.attribute("variant")}="filled"], [${chatBubbleOptions.attribute("variant")}="auto"][data-chat-role="user"]) {
    padding: 8px 14px;
    border-color: transparent;
    border-radius: ${chatTokens.bubbleRadius};
    line-height: ${uiTokens.type.line.body};
    background: ${uiTokens.surface.fill};
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${chatBubblePartRefs.root}:is([${chatBubbleOptions.attribute("variant")}="filled"], [${chatBubbleOptions.attribute("variant")}="auto"][data-chat-role="user"]) {
    /* A fill takes no edge; the question reads as one soft pill. */
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
    border-radius: ${chatTokens.bubbleRadius};
  }

  ${messagePartRefs.content} :where(p),
  ${chatBubblePartRefs.root} :where(p) {
    white-space: pre-wrap;
  }

  /* Block spacing, headings, lists, code, quotes and links inside content take
     the shared reading rhythm from shared/prose.styles.ts. */

  ${messagePartRefs.header},
  ${messagePartRefs.footer} {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group} ${uiTokens.space.section};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }

  ${messagePartRefs.footer} {
    margin-top: ${uiTokens.space.group};
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.footer} {
    justify-content: flex-end;
    grid-column: 1 / -1;
    grid-row: 3;
  }

  ${messagePartRefs.root}[data-error] ${messagePartRefs.status} {
    color: ${uiTokens.status.danger};
  }

  /* Message actions keep a fixed, normal-flow placeholder so copy/expand never
  sit on top of the next message and never shift the reading position on
  engagement. Their space is compact and stable; touch/keyboard stay in flow. */
  ${messagePartRefs.actionGroup} {
    margin-top: 6px;
    opacity: 0;
    transition: opacity ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }

  ${messagePartRefs.root}[data-chat-role="assistant"] ${messagePartRefs.actionGroup} {
    margin-inline-start: -6px;
  }

  ${messagePartRefs.root}:hover ${messagePartRefs.actionGroup},
  ${messagePartRefs.root}:focus-within ${messagePartRefs.actionGroup} {
    opacity: 1;
  }

  ${messageActionsPartRefs.root} {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-height: 28px;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messageActionsPartRefs.root} {
    justify-content: flex-end;
  }

  /* Native action buttons get a quiet fallback. Registered controls keep their
  own variants, sizes and disabled feedback when composed into this slot. */
  :where(${messageActionsPartRefs.root} button:not(${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"], ${buttonPartRefs.root})) {
    display: inline-flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    box-sizing: border-box;
    min-height: ${uiTokens.control.small};
    padding: 0 ${uiTokens.space.group};
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: ${uiTokens.ink.tertiary};
    cursor: pointer;
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.caption};
  }

  :where(${messageActionsPartRefs.root} button:not(${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"], ${buttonPartRefs.root})):hover:not(:disabled) {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.secondary};
  }

  ${messageActionsPartRefs.root} ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"],
  ${messageActionsPartRefs.root} button[aria-label]:has(> svg) {
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    min-width: 28px;
    min-height: 28px;
    padding: 6px;
    justify-content: center;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: ${uiTokens.ink.tertiary};
  }

  ${messageActionsPartRefs.root} button[aria-label]:has(> svg) > span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  ${messageActionsPartRefs.root} button svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }

  ${messageActionsPartRefs.root} button[aria-label]:has(> svg):hover:not(:disabled),
  ${messageActionsPartRefs.root} ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]:hover:not(:disabled) {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.secondary};
  }

  /* A continued message groups under its turn through spacing alone. Its author
  and time stay visible so a run of consecutive replies never loses who is
  speaking; dropping the author made later deliveries read as anonymous. */
  :where(${messageActionsPartRefs.root} button:not(${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"], ${buttonPartRefs.root})):focus-visible {
    ${ui.focus.ring}
  }

  .chat-copy-icon {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
    flex: 0 0 auto;
  }

  ${messagePartRefs.time} {
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.caption};
  }

  @container message-list (max-width: 600px) {
    ${messagePartRefs.root}[data-chat-role="user"] {
      max-width: min(90%, 580px);
    }
  }

  @media (pointer: coarse) {
    ${messagePartRefs.actionGroup} {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${messageActionsPartRefs.root} {
      transition: none;
    }
  }

  ${messagePartRefs.root}[data-chat-role="assistant"] ${messagePartRefs.author} {
    color: ${uiTokens.ink.primary};
  }

  ${messagePartRefs.root}[data-chat-role="assistant"] ${messagePartRefs.body} {
    display: grid;
    gap: 14px;
  }

  /* Copy and the time share the row under the bubble, so the reserved action
  placeholder does not add a second row between this message and the next. */
  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.body} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    justify-items: end;
    align-items: center;
    row-gap: 6px;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.content} {
    grid-column: 1 / -1;
    grid-row: 1;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.actionGroup} {
    grid-column: 1;
    grid-row: 2;
    margin-top: 0;
  }

  ${messagePartRefs.root}[data-chat-role="user"] ${messagePartRefs.time} {
    color: ${uiTokens.ink.tertiary};
  }
  /* In a narrow list the avatar gutter would take a sixth of the line; the author line already
  names who speaks, so the body takes the full width. */
  @container message-list (max-width: 400px) {
    ${messagePartRefs.root}:has(> ${messagePartRefs.avatar}) {
      display: block;
    }
    ${messagePartRefs.avatar} {
      display: none;
    }
  }
`;
