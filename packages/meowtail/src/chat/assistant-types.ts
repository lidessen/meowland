import type { AssistantViewController } from "./assistant-controller";
import type { ComposerTrigger } from "./composer-triggers";
import type { ChatComposerValueChangeReason } from "./composer";
import type { SelectValueChangeReason } from "../components/select";
import type { ChangeDetails } from "../shared/change-details";
import type { IconName } from "../icons/icon";
import type { Child, Props } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import type { ChatAttachmentItem } from "./attachments";
import type { ChatMessageRole, ChatMessageStatus } from "./message";
import type { WorkStatus } from "../components/status-dot";

export interface AssistantAttachment extends Omit<ChatAttachmentItem, "onRemove"> {
  /** Optional local source. The component never uploads or persists files. */
  file?: File;
}

export interface AssistantDraft {
  text: string;
  attachments: readonly AssistantAttachment[];
}

export type AssistantDraftChangeReason =
  | ChatComposerValueChangeReason
  | "attachment-add"
  | "attachment-remove"
  | "submit-accepted";
export type AssistantChoiceChangeReason = SelectValueChangeReason;

export interface AssistantProcessStep {
  id: string;
  title: string;
  description?: string;
  statusText?: string;
  status?: WorkStatus;
}

/** Serializable tool data. Actions only notify the host; they never execute the tool. */
export interface AssistantToolPart {
  id: string;
  kind: "tool";
  label: string;
  /** The tool's type glyph (terminal, file-text, search…); the generic tool glyph otherwise. */
  icon?: IconName;
  summary?: string;
  status?: WorkStatus;
  statusLabel?: string;
  input?: string;
  output?: string;
  outputSummary?: string;
  maxLines?: number;
  defaultOpen?: boolean;
  canRetry?: boolean;
  canCancel?: boolean;
  retryDisabled?: boolean;
  cancelDisabled?: boolean;
}

/** Execution and reply facts are independent, including after a task succeeds. */
export interface AssistantTaskPart {
  id: string;
  kind: "task";
  title: string;
  status: WorkStatus;
  statusLabel?: string;
  description?: string;
  executionText?: string;
  replyText?: string;
  progress?: { value: number; max: number; label: string };
  steps?: readonly AssistantProcessStep[];
}

export type AssistantMessagePart =
  | AssistantToolPart
  | AssistantTaskPart
  | { id: string; kind: "text"; text: string }
  | { id: string; kind: "code"; code: string; language?: string }
  | {
      id: string;
      kind: "process";
      title: string;
      /**
       * The group's lifecycle, shown as the shared state badge after the title. Whether the
       * badge exists is fixed by the part's first value; later values update it in place.
       * Omit it to keep the title and `statusText` alone.
       */
      status?: WorkStatus;
      /** A quiet fact after the badge (or alone), such as "3 steps · returned". */
      statusText?: string;
      steps: readonly AssistantProcessStep[];
      defaultOpen?: boolean;
    }
  | { id: string; kind: "attachments"; items: readonly AssistantAttachment[] };

export interface AssistantMessage {
  id: string;
  role: ChatMessageRole;
  author: string;
  timestamp?: string;
  status?: ChatMessageStatus;
  parts: readonly AssistantMessagePart[];
}

export interface AssistantActivity {
  title: string;
  statusText: string;
  status?: WorkStatus;
  description?: string;
  steps?: readonly AssistantProcessStep[];
}

/** Display facts supplied by the owner. Returned execution and a published reply are distinct. */
export interface AssistantWork {
  id: string;
  title: string;
  summary?: string;
  statusText: string;
  status?: WorkStatus;
  executionText?: string;
  replyText?: string;
  detail?: string;
  readState?: "ready" | "loading" | "error" | "unavailable";
  feedback?: string;
  steps?: readonly AssistantProcessStep[];
}

export interface AssistantQuestion {
  id: string;
  title: string;
  description?: string;
  options?: readonly { value: string; label: string }[];
  state: "open" | "submitting" | "answered" | "unavailable";
  feedback?: string;
}

export interface AssistantChoice {
  value: string;
  label: string;
  disabled?: boolean;
}

export type AssistantMessageAction = "good" | "bad" | "regenerate";

export interface AssistantViewProps extends Props {
  title?: string;
  description?: string;
  messages: MaybeSignal<readonly AssistantMessage[]>;
  /** First loading, empty, and refresh failure with retained messages are separate states. */
  readState?: MaybeSignal<"ready" | "loading" | "error">;
  readFeedback?: MaybeSignal<string>;
  activity?: MaybeSignal<AssistantActivity | undefined>;
  work?: MaybeSignal<readonly AssistantWork[]>;
  questions?: MaybeSignal<readonly AssistantQuestion[]>;
  /** Supplying draft makes the host its sole owner, even for a plain value. */
  draft?: MaybeSignal<AssistantDraft>;
  defaultDraft?: AssistantDraft;
  readOnly?: MaybeSignal<boolean>;
  controller?: AssistantViewController;
  onDraftChange?: (
    draft: AssistantDraft,
    details: ChangeDetails<AssistantDraftChangeReason>,
  ) => void;
  /** Only an explicit accepted:true may clear an unchanged submitted snapshot. */
  onSubmit?: (draft: AssistantDraft) => { accepted: boolean } | Promise<{ accepted: boolean }>;
  /** Host attachment ingestion. Return normalized entries or update controlled draft. No upload is implicit. */
  onAttach?: (
    files: readonly File[],
  ) => readonly AssistantAttachment[] | void | Promise<readonly AssistantAttachment[] | void>;
  /** Disable local file selection when the host supports only already-normalized attachments. */
  allowAttachments?: boolean;
  disabled?: MaybeSignal<boolean>;
  disabledReason?: MaybeSignal<string>;
  models?: MaybeSignal<readonly AssistantChoice[]>;
  model?: MaybeSignal<string>;
  onModelChange?: (value: string, details: ChangeDetails<AssistantChoiceChangeReason>) => void;
  reasoningOptions?: MaybeSignal<readonly AssistantChoice[]>;
  reasoning?: MaybeSignal<string>;
  onReasoningChange?: (value: string, details: ChangeDetails<AssistantChoiceChangeReason>) => void;
  onAnswer?: (questionId: string, answer: string) => void | Promise<void>;
  onDismissQuestion?: (questionId: string) => void;
  /** An explicit host intent. The host owns availability, execution and subsequent state. */
  onToolAction?: (messageId: string, partId: string, action: "retry" | "cancel") => void;
  /** Feedback and regeneration intents on a finished reply; supplying it shows those actions. Copy is built in. */
  onMessageAction?: (messageId: string, action: AssistantMessageAction) => void;
  /** The column of the reader's own messages over the transcript; on by default. */
  history?: boolean;
  onRefreshWork?: (workId: string) => void;
  onLoadOlder?: () => void;
  loadingOlder?: MaybeSignal<boolean>;
  /** Return undefined to keep the default renderer for this one part. */
  renderPart?: (part: AssistantMessagePart, message: AssistantMessage) => Child | undefined;
  renderWorkDetail?: (work: AssistantWork) => Child | undefined;
  composerTrailing?: Child;
  /**
   * Characters that open host suggestions in the composer (`@` mentions, `/` commands). Fixed for
   * the mount. Accepted suggestions become draft text; structured references stay with the host.
   */
  composerTriggers?: readonly ComposerTrigger[];
  headerActions?: Child;
  labels?: MaybeSignal<Partial<AssistantLabels>>;
}

/** Central default copy, overridable through the component's data and localized host wrappers. */
export const assistantCopy = {
  title: "Assistant",
  messages: "Messages",
  latest: "Back to latest",
  older: "Load older messages",
  loading: "Loading messages…",
  empty: "How can I help?",
  emptyDescription: "Write a message or attach a file to begin.",
  readError: "Messages could not be refreshed. Previously read messages are retained.",
  composer: "Message",
  placeholder: "Write a message…",
  send: "Send message",
  attach: "Attach files",
  model: "Model",
  reasoning: "Reasoning",
  rejected: "The message was not accepted. Your draft is retained.",
  submitError: "The message could not be sent. Your draft is retained.",
  attachError: "The files could not be attached. Your draft is retained.",
  activity: "Activity",
  close: "Close activity",
  back: "Back to activity",
  current: "Current activity",
  noActivity: "No current activity reported.",
  background: "Background work",
  noWork: "No background work reported.",
  questions: "Needs your answer",
  answer: "Answer",
  answerPlaceholder: "Write your answer…",
  dismiss: "Dismiss",
  answerError: "The answer could not be submitted. Your answer is retained.",
  questionSubmitting: "Submitting answer…",
  questionAnswered: "Answer received",
  questionUnavailable: "This question is no longer available.",
  workLoading: "Loading details…",
  workError: "Details could not be refreshed. Previously read content is retained.",
  workUnavailable: "These details are no longer available.",
  refresh: "Refresh details",
  details: "Details",
  copy: "Copy reply",
  copied: "Copied",
  good: "Good response",
  bad: "Bad response",
  regenerate: "Regenerate",
  history: "Your messages",
  closeHistory: "Close your messages",
} as const;

export type AssistantLabels = { readonly [Key in keyof typeof assistantCopy]: string };
