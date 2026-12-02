import { h, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";

export interface ChatMessageListLabels {
  /** The log's accessible name when `aria-label` is not given. Defaults to "Message log". */
  log?: string;
}

export interface ChatMessageListProps extends Props {
  /** Live built-in copy for the log. */
  labels?: MaybeSignal<ChatMessageListLabels>;
  /** Retired. Use `aria-label`. */
  ariaLabel?: never;
}

/** The ordered messages of a conversation, announced as a log. */
export function ChatMessageList(
  { children, labels, ref, ...props }: ChatMessageListProps,
  context: Context<typeof ChatMessageList>,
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
ChatMessageList.meta = {
  name: "chat-message-list",
  parts: ["root"],
} as const;

export interface ChatMessageListContentProps extends Props {}

/** The independently rendered message target inside a ChatMessageList. */
export function ChatMessageListContent(
  { children, ref, ...props }: ChatMessageListContentProps,
  context: Context<typeof ChatMessageListContent>,
) {
  return (
    <div {...props} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}
ChatMessageListContent.meta = { name: "chat-message-list-content", parts: ["root"] } as const;

export interface ChatMessageListDateProps extends Props {
  label?: never;
}

/** A date separator that keeps its visual treatment in the Chat theme; its children are the date. */
export function ChatMessageListDate(
  { children, ref, ...props }: ChatMessageListDateProps,
  context: Context<typeof ChatMessageListDate>,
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
ChatMessageListDate.meta = { name: "chat-message-list-date", parts: ["root"] } as const;

/** Hosts one message; the caller determines continuity from its own message identity. */
export function ChatMessageListItem(
  { children, continuation = false, ref, ...props }: Props & { continuation?: boolean },
  context: Context<typeof ChatMessageListItem>,
) {
  return (
    <div {...props} data-chat-continuation={String(continuation)} ref={[context.parts.root, ref]}>
      {children}
    </div>
  );
}
ChatMessageListItem.meta = { name: "chat-message-list-item", parts: ["root"] } as const;
