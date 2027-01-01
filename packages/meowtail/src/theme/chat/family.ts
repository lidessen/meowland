import type { ThemeFamily } from "../families";
import { chatTokens } from "./tokens";
// Import order is grouped by style similarity so adjacent CSS templates share gzip's
// 32KB sliding window; cascade order is owned by the `chatStyles` arrays below.
import { taskStyles } from "./task.styles";
import { chatPopoverStyles } from "./popover.styles";
import { chatRecordsStyles } from "./records.styles";
import { reasoningStyles } from "./reasoning.styles";
import { chatProseStyles } from "./prose.styles";
import { chatStatusStyles } from "./status.styles";
import { chatActionRowStyles } from "./action-row.styles";
import { chatImagePreviewStyles } from "./image-preview.styles";
import { questionStyles } from "./question.styles";
import { chatFrameStyles } from "./frame.styles";
import { assistantStyles } from "./assistant.styles";
import { composerPanelStyles } from "./composer-panel.styles";
import { chatHeaderStyles } from "./header.styles";
import { attachmentsStyles } from "./attachments.styles";
import { conversationStyles } from "./conversation.styles";
import { chatStateBadgeStyles } from "./state-badge.styles";
import { messageStyles } from "./message.styles";
import { promptInputStyles } from "./prompt-input.styles";

/**
 * The chat family: Message, PromptInput, Conversation, Tool, Task, Reasoning, the Assistant and
 * the rest of `meowtail/chat`. Add it to `defineMeowtailTheme({ families: [chatStyles] })` when an
 * app renders any of them.
 */
export const chatStyles: ThemeFamily = /* @__PURE__ */ Object.freeze({
  name: "chat",
  tokens: [chatTokens],
  components: [
    taskStyles,
    chatPopoverStyles,
    chatHeaderStyles,
    chatStatusStyles,
    chatFrameStyles,
    messageStyles,
    chatProseStyles,
    reasoningStyles,
    promptInputStyles,
    composerPanelStyles,
    chatRecordsStyles,
    questionStyles,
    conversationStyles,
    attachmentsStyles,
    chatImagePreviewStyles,
  ],
  shared: [chatStateBadgeStyles, chatActionRowStyles],
  // The complete Assistant composes the chat families above, so it follows them.
  composites: [assistantStyles],
} as const);
