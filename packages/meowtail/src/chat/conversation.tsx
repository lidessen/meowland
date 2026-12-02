import { composePartRef, h, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
  createScrollAreaController,
} from "../components/scroll-area";
import { configureScrollAreaForChat } from "../internal/scroll-area";

export interface ChatConversationLabels {
  /** The reading area's accessible name. Defaults to "Conversation reading area". */
  viewport?: string;
  /** The return-to-latest button's text. Defaults to "Back to latest message". */
  latest?: string;
}

export interface ChatConversationProps extends Props {
  /** Live built-in copy: the reading area's name and the return-to-latest button. */
  labels?: MaybeSignal<ChatConversationLabels>;
  /** Retired. Use `labels.viewport`. */
  ariaLabel?: never;
  /** Retired. Use `labels.latest`. */
  latestLabel?: never;
}

export interface ChatConversationLatestProps extends Props {
  /** Live built-in copy: the button's text when there are no children. */
  labels?: MaybeSignal<Pick<ChatConversationLabels, "latest">>;
}

/**
 * A normal-flow action for hosts that already own transcript scrolling.
 * Place it beside the host viewport in a height-constrained column; the host
 * owns visibility, returning to the end and restoring viewport focus.
 */
export function ChatConversationLatest(
  { children, labels, ref, ...props }: ChatConversationLatestProps,
  context: Context<typeof ChatConversationLatest>,
) {
  return (
    <button type="button" {...props} ref={[context.parts.root, ref]}>
      {children ?? derived(() => unwrap(labels)?.latest ?? "Back to latest message")}
    </button>
  );
}

/**
 * A scrolling transcript that follows new messages.
 * Optional scroll owner for append-only transcripts. Give the root a constrained height, or place
 * it in a height-constrained flex column, where it takes the free space.
 * Do not combine with an application-owned scroll controller. Children can use ChatMessageList.
 */
export function ChatConversation(
  { children, labels, ref, ...props }: ChatConversationProps,
  context: Context<typeof ChatConversation>,
) {
  const hidden = signal(true);
  const controller = createScrollAreaController();
  configureScrollAreaForChat(controller, () => {
    hidden.value = controller.isAtEnd();
  });
  let viewport: HTMLElement | undefined;
  const parts = context.parts;
  return (
    <ScrollArea
      {...props}
      stickToEnd
      controller={controller}
      ref={[composePartRef(parts.root), ref]}
    >
      <ScrollAreaViewport
        role="region"
        aria-label={derived(() => unwrap(labels)?.viewport ?? "Conversation reading area")}
        tabIndex={0}
        ref={[
          composePartRef(parts.viewport),
          (element: HTMLElement) => {
            viewport = element;
            return () => {
              if (viewport === element) viewport = undefined;
            };
          },
        ]}
      >
        <ScrollAreaContent style={{ display: "flow-root" }} ref={composePartRef(parts.content)}>
          {children}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ChatConversationLatest
        labels={labels}
        hidden={hidden}
        onClick={() => {
          controller.scrollToEnd();
          viewport?.focus({ preventScroll: true });
        }}
      />
    </ScrollArea>
  );
}

const conversationMeta = {
  name: "chat-conversation",
  parts: ["root", "viewport", "content"],
} as const;
ChatConversation.meta = conversationMeta;
ChatConversationLatest.meta = { name: "chat-conversation-latest", parts: ["root"] } as const;
