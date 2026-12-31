export {
  Attachments,
  type AttachmentItem,
  type AttachmentsLabels,
  type AttachmentsProps,
} from "./attachments";
export {
  PromptInput,
  PromptInputAttachments,
  PromptInputHint,
  PromptInputSubmitContent,
  PromptInputTrailing,
  createChatComposerController,
  type PromptInputController,
  type PromptInputValueChangeReason,
  type PromptInputProps,
  type PromptInputLabels,
  type PromptInputInput,
  type PromptInputSubmit,
} from "./prompt-input";
export {
  findComposerTrigger,
  insertComposerSuggestion,
  composerQueryLimit,
  type ComposerSuggestion,
  type ComposerSuggestContext,
  type ComposerTrigger,
  type ComposerTriggerMatch,
} from "./composer-triggers";
export { promptInputOptions } from "./prompt-input.options";
export {
  ComposerPanel,
  ComposerPanelMeta,
  createComposerPanelController,
  type ComposerPanelController,
  type ComposerPanelProps,
} from "./composer-panel";
export { ChatFrame, type ChatFrameProps } from "./frame";
export {
  AssistantView,
  assistantCopy,
  type AssistantViewProps,
  type AssistantDraft,
  type AssistantDraftChangeReason,
  type AssistantChoiceChangeReason,
  type AssistantAttachment,
  type AssistantMessage,
  type AssistantMessagePart,
  type AssistantMessageAction,
  type AssistantToolPart,
  type AssistantTaskPart,
  type AssistantProcessStep,
  type AssistantActivity,
  type AssistantWork,
  type AssistantQuestion,
  type AssistantChoice,
  type AssistantLabels,
} from "./assistant";
export {
  createAssistantViewController,
  type AssistantViewController,
} from "./assistant-controller";
export {
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderStatus,
  type ChatHeaderProps,
} from "./header";
export {
  Message,
  MessageActionGroup,
  MessageAvatar,
  MessageFooter,
  MessageHeader,
  type MessageProps,
  type MessageRole,
  type MessageStatus,
  type MessageLabels,
} from "./message";
export { MessageActions, type MessageActionsProps } from "./message-actions";
export {
  MessageList,
  MessageListContent,
  MessageListItem,
  MessageListDate,
  type MessageListContentProps,
  type MessageListDateProps,
  type MessageListLabels,
  type MessageListProps,
} from "./message-list";
export {
  ChatStatus,
  type ChatStatusProps,
  type ChatStatusState,
  type PresenceStatus,
} from "./status";
export { Tool, ToolDetail, toolOptions, type ToolProps, type ToolLabels } from "./tool";
export { Task, TaskFooter, type TaskProps, type TaskProgress } from "./task";
export { ChatProcess, type ChatProcessProps } from "./process";
export { Reasoning, type ReasoningProps } from "./reasoning";
export {
  Question,
  QuestionActions,
  QuestionContent,
  QuestionDescription,
  QuestionEyebrow,
  QuestionFeedback,
  QuestionTitle,
  type QuestionLabels,
  type QuestionProps,
} from "./question";
export { ChatBubble, type ChatBubbleProps } from "./bubble";
export { conversationOptions } from "./conversation.options";
export { chatBubbleOptions } from "./bubble.options";
export {
  Conversation,
  ConversationLatest,
  type ConversationLabels,
  type ConversationLatestProps,
  type ConversationProps,
} from "./conversation";
export { AssistantComposer } from "./assistant-composer";
export { AssistantMarkdown } from "./assistant-markdown";
export { AssistantQuestionView } from "./assistant-question";
export { AssistantSteps } from "./assistant-content";

type ChatComponentParts<C> = C extends {
  readonly meta: { readonly parts: readonly (infer Part extends string)[] };
}
  ? Part
  : never;

declare module "meowjsx" {
  interface ComponentRegistryMap {
    conversation: {
      parts: ChatComponentParts<typeof import("./conversation").Conversation>;
    };
    "conversation-latest": {
      parts: ChatComponentParts<typeof import("./conversation").ConversationLatest>;
    };
    attachments: {
      parts: ChatComponentParts<typeof import("./attachments").Attachments>;
    };
    "message-list": {
      parts: ChatComponentParts<typeof import("./message-list").MessageList>;
    };
    "message-list-content": {
      parts: ChatComponentParts<typeof import("./message-list").MessageListContent>;
    };
    "message-list-date": {
      parts: ChatComponentParts<typeof import("./message-list").MessageListDate>;
    };
    "message-list-item": {
      parts: ChatComponentParts<typeof import("./message-list").MessageListItem>;
    };
    "message-actions": {
      parts: ChatComponentParts<typeof import("./message-actions").MessageActions>;
    };
    "composer-panel": {
      parts: ChatComponentParts<typeof import("./composer-panel").ComposerPanel>;
    };
    reasoning: { parts: ChatComponentParts<typeof import("./reasoning").Reasoning> };
    "chat-frame": { parts: ChatComponentParts<typeof import("./frame").ChatFrame> };
    "assistant-view": { parts: ChatComponentParts<typeof import("./assistant").AssistantView> };
    "chat-process": { parts: ChatComponentParts<typeof import("./process").ChatProcess> };
    question: { parts: ChatComponentParts<typeof import("./question").Question> };
    "chat-header": { parts: ChatComponentParts<typeof import("./header").ChatHeader> };
    "chat-status": { parts: ChatComponentParts<typeof import("./status").ChatStatus> };
    message: { parts: ChatComponentParts<typeof import("./message").Message> };
    "prompt-input": { parts: ChatComponentParts<typeof import("./prompt-input").PromptInput> };
    tool: { parts: ChatComponentParts<typeof import("./tool").Tool> };
    task: { parts: ChatComponentParts<typeof import("./task").Task> };
  }
}
