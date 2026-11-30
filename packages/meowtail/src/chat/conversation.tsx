import { composePartRef, h, type Context, type Props } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
  createScrollAreaController,
} from "../components/scroll-area";
import { configureScrollAreaForChat } from "../internal/scroll-area";

export interface ChatConversationProps extends Props {
  ariaLabel?: string;
  latestLabel?: string;
}

/**
 * A normal-flow action for hosts that already own transcript scrolling.
 * Place it beside the host viewport in a height-constrained column; the host
 * owns visibility, returning to the end and restoring viewport focus.
 */
export function ChatConversationLatest(
  { children, ref, ...props }: Props,
  context: Context<typeof ChatConversationLatest>,
) {
  return (
    <button type="button" {...props} ref={[context.parts.root, ref]}>
      {children ?? "Back to latest message"}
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
  {
    children,
    ariaLabel = "Conversation reading area",
    latestLabel = "Back to latest message",
    ref,
    ...props
  }: ChatConversationProps,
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
        aria-label={ariaLabel}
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
        hidden={hidden}
        onClick={() => {
          controller.scrollToEnd();
          viewport?.focus({ preventScroll: true });
        }}
      >
        {latestLabel}
      </ChatConversationLatest>
    </ScrollArea>
  );
}

const conversationMeta = {
  name: "chat-conversation",
  parts: ["root", "viewport", "content"],
} as const;
ChatConversation.meta = conversationMeta;
ChatConversationLatest.meta = { name: "chat-conversation-latest", parts: ["root"] } as const;
