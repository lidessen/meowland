import { h, type Context, type Props } from "meowjsx";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChatBubble } from "./bubble";
import { StatusDot } from "../components/status-dot";
import { messageRoleContext } from "./message-context";

export type ChatMessageRole = "user" | "assistant" | "system" | "tool";
export type ChatMessageStatus = "complete" | "streaming" | "error" | "pending";
export interface ChatMessageLabels {
  pending: string;
  streaming: string;
  error: string;
}

const defaultLabels: ChatMessageLabels = {
  pending: "Waiting",
  streaming: "Generating",
  error: "Incomplete",
};

export interface ChatMessageProps extends Props {
  role: ChatMessageRole;
  author: string;
  timestamp?: string;
  dateTime?: string;
  status?: MaybeSignal<ChatMessageStatus>;
  labels?: MaybeSignal<Partial<ChatMessageLabels>>;
  avatar?: never;
  actions?: never;
  header?: never;
  footer?: never;
  /** Omit the automatic surface when composing multiple bubbles, files or process blocks. */
  surface?: "auto" | "none";
  /** Joins a reply, retaining its author and the column of a supplied avatar. */
  continuation?: boolean;
}

/** The status badge's tone: work in progress, a failure, or a quiet standby. */
const messageStatusTone = (status: ChatMessageStatus) =>
  status === "streaming" ? "processing" : status === "error" ? "danger" : "idle";

const message = createPartScope<Context<typeof ChatMessage>["parts"]>("ChatMessage");

/**
 * One message in a conversation: the author, the time, the body and its actions. Compose the
 * regions as direct children: a `ChatMessageAvatar` in front of the body, a `ChatMessageHeader`
 * that replaces the author line, a `ChatMessageFooter` after the content and a
 * `ChatMessageActionGroup` after the footer. The message lifts them out by component identity;
 * every other child is the content inside the message surface.
 */
export function ChatMessage(
  {
    children,
    role,
    author,
    timestamp,
    dateTime,
    status = "complete",
    labels,
    surface = "auto",
    continuation = false,
    ref,
    ...props
  }: ChatMessageProps,
  context: Context<typeof ChatMessage>,
) {
  const parts = context.parts;
  const {
    parts: [avatar, header, footer, groups],
    rest: content,
  } = takeParts(
    children,
    ChatMessageAvatar,
    ChatMessageHeader,
    ChatMessageFooter,
    ChatMessageActionGroup,
  );
  const lifecycle = derived(() => unwrap(status));
  const badge = derived(() => {
    const state = lifecycle.value;
    if (state === "complete") return null;
    const marker = state === "streaming" ? "running" : state === "error" ? "error" : "queued";
    const label = unwrap(labels)?.[state] ?? defaultLabels[state];
    return (
      <span data-tone={messageStatusTone(state)} ref={parts.status}>
        <StatusDot status={marker} />
        {label}
      </span>
    );
  });
  return (
    <messageRoleContext.Provider value={role}>
      <article
        {...props}
        data-chat-role={role}
        data-pending={derived(() => (lifecycle.value === "pending" ? "" : undefined))}
        data-streaming={derived(() => (lifecycle.value === "streaming" ? "" : undefined))}
        data-error={derived(() => (lifecycle.value === "error" ? "" : undefined))}
        data-chat-continuation={continuation}
        ref={[parts.root, ref]}
      >
        <message.Provider value={parts}>{avatar}</message.Provider>
        <div ref={parts.body}>
          {header.length ? (
            <message.Provider value={parts}>{header}</message.Provider>
          ) : (
            <div ref={parts.meta}>
              <strong ref={parts.author}>{author}</strong>
              {timestamp ? (
                <time datetime={dateTime} ref={parts.time}>
                  {timestamp}
                </time>
              ) : null}
              {badge}
            </div>
          )}
          <div ref={parts.content}>
            {surface === "none" ? content : <ChatBubble>{content}</ChatBubble>}
          </div>
          <message.Provider value={parts}>
            {footer}
            {groups}
          </message.Provider>
        </div>
      </article>
    </messageRoleContext.Provider>
  );
}

ChatMessage.meta = {
  name: "chat-message",
  parts: [
    "root",
    "avatar",
    "body",
    "meta",
    "author",
    "time",
    "status",
    "content",
    "actionGroup",
    "header",
    "footer",
  ],
} as const;

/** The row of actions under a message, shown on hover or focus. */
export function ChatMessageActionGroup(props: PartProps) {
  return message.part("actionGroup", "div", props);
}

/** The column in front of the message body, such as an Avatar. */
export function ChatMessageAvatar(props: PartProps) {
  return message.part("avatar", "div", props);
}
/** Replaces the author, time and status line. */
export function ChatMessageHeader(props: PartProps) {
  return message.part("header", "div", props);
}
/** Facts or controls after the content, such as sources. */
export function ChatMessageFooter(props: PartProps) {
  return message.part("footer", "div", props);
}
