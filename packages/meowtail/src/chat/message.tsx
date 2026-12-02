import { h, type Context, type Props } from "meowjsx";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { ChatBubble } from "./bubble";
import { StatusDot } from "../components/status-dot";
import { messageRoleContext } from "./message-context";

export type MessageRole = "user" | "assistant" | "system" | "tool";
export type MessageStatus = "complete" | "streaming" | "error" | "pending";
export interface MessageLabels {
  pending: string;
  streaming: string;
  error: string;
}

const defaultLabels: MessageLabels = {
  pending: "Waiting",
  streaming: "Generating",
  error: "Incomplete",
};

export interface MessageProps extends Props {
  role: MessageRole;
  author: string;
  timestamp?: string;
  dateTime?: string;
  status?: MaybeSignal<MessageStatus>;
  labels?: MaybeSignal<Partial<MessageLabels>>;
  avatar?: never;
  actions?: never;
  header?: never;
  footer?: never;
  /** Omit the automatic surface when composing multiple bubbles, files or process blocks. */
  surface?: "auto" | "none";
  /** Joins a reply, retaining its author and the column of a supplied avatar. */
  continuation?: boolean;
}

const message = createPartScope<Context<typeof Message>["parts"]>("Message");

/**
 * One message in a conversation: the author, the time, the body and its actions. Compose the
 * regions as direct children: a `MessageAvatar` in front of the body, a `MessageHeader`
 * that replaces the author line, a `MessageFooter` after the content and a
 * `MessageActionGroup` after the footer. The message lifts them out by component identity;
 * every other child is the content inside the message surface.
 */
export function Message(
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
  }: MessageProps,
  context: Context<typeof Message>,
) {
  const parts = context.parts;
  const {
    parts: [avatar, header, footer, groups],
    rest: content,
  } = takeParts(children, MessageAvatar, MessageHeader, MessageFooter, MessageActionGroup);
  const lifecycle = derived(() => unwrap(status));
  const badge = derived(() => {
    const state = lifecycle.value;
    if (state === "complete") return null;
    const marker = state === "streaming" ? "running" : state === "error" ? "error" : "queued";
    const label = unwrap(labels)?.[state] ?? defaultLabels[state];
    return (
      <span data-status={marker} ref={parts.status}>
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
        <message.Lift parts={parts}>{avatar}</message.Lift>
        <div ref={parts.body}>
          {header.length ? (
            <message.Lift parts={parts}>{header}</message.Lift>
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
          <message.Lift parts={parts}>
            {footer}
            {groups}
          </message.Lift>
        </div>
      </article>
    </messageRoleContext.Provider>
  );
}

Message.meta = {
  name: "message",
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
export function MessageActionGroup(props: PartProps) {
  return message.lifted("actionGroup", "div", props);
}

/** The column in front of the message body, such as an Avatar. */
export function MessageAvatar(props: PartProps) {
  return message.lifted("avatar", "div", props);
}
/** Replaces the author, time and status line. */
export function MessageHeader(props: PartProps) {
  return message.lifted("header", "div", props);
}
/** Facts or controls after the content, such as sources. */
export function MessageFooter(props: PartProps) {
  return message.lifted("footer", "div", props);
}
