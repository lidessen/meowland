import { h, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";

export interface MessageListLabels {
  /** The log's accessible name when `aria-label` is not given. Defaults to "Message log". */
  log?: string;
}

export interface MessageListProps extends Props {
  /** Live built-in copy for the log. */
  labels?: MaybeSignal<MessageListLabels>;
  /** Retired. Use `aria-label`. */
  ariaLabel?: never;
}

/** The ordered messages of a conversation, announced as a log. */
export function MessageList(
  { children, labels, ref, ...props }: MessageListProps,
  context: Context<typeof MessageList>,
) {
  return (
    <div
      {...props}
      role="log"
      aria-label={props["aria-label"] ?? derived(() => unwrap(labels)?.log ?? "Message log")}
      aria-live="polite"
      ref={[context.parts.root, ref]}
    >
      {children}
    </div>
  );
}
MessageList.meta = {
  name: "message-list",
  parts: ["root"],
} as const;

export interface MessageListContentProps extends Props {}

/** The independently rendered message target inside a MessageList. */
export function MessageListContent(
  { children, ref, ...props }: MessageListContentProps,
  context: Context<typeof MessageListContent>,
) {
  return (
    <div {...props} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}
MessageListContent.meta = { name: "message-list-content", parts: ["root"] } as const;

export interface MessageListDateProps extends Props {
  label?: never;
}

/** A date separator that keeps its visual treatment in the Chat theme; its children are the date. */
export function MessageListDate(
  { children, ref, ...props }: MessageListDateProps,
  context: Context<typeof MessageListDate>,
) {
  return (
    <div
      {...props}
      role="separator"
      aria-label={props["aria-label"] ?? (typeof children === "string" ? children : undefined)}
      ref={[context.parts.root, ref]}
    >
      {children}
    </div>
  );
}
MessageListDate.meta = { name: "message-list-date", parts: ["root"] } as const;

/** Hosts one message; the caller determines continuity from its own message identity. */
export function MessageListItem(
  { children, continuation = false, ref, ...props }: Props & { continuation?: boolean },
  context: Context<typeof MessageListItem>,
) {
  return (
    <div {...props} data-chat-continuation={String(continuation)} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}
MessageListItem.meta = { name: "message-list-item", parts: ["root"] } as const;
