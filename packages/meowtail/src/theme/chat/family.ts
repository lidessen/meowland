import type { ThemeFamily } from "../families";
import { chatTokens } from "./tokens";
import { chatImagePreviewStyles } from "./image-preview.styles";
import { chatPopoverStyles } from "./popover.styles";
import { chatActionRowStyles } from "./action-row.styles";
import { chatProseStyles } from "./prose.styles";
import { chatStateBadgeStyles } from "./state-badge.styles";
import { assistantStyles } from "./assistant.styles";
import { attachmentsStyles } from "./attachments.styles";
import { composerPanelStyles } from "./composer-panel.styles";
import { conversationStyles } from "./conversation.styles";
import { chatFrameStyles } from "./frame.styles";
import { chatHeaderStyles } from "./header.styles";
import { messageStyles } from "./message.styles";
import { promptInputStyles } from "./prompt-input.styles";
import { questionStyles } from "./question.styles";
import { reasoningStyles } from "./reasoning.styles";
import { chatRecordsStyles } from "./records.styles";
import { chatStatusStyles } from "./status.styles";
import { taskStyles } from "./task.styles";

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
