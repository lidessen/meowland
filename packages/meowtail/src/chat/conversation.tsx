import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { conversationOptions } from "./conversation.options";
import { composePartRef, h, type Context, type Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
  createScrollAreaController,
} from "../components/scroll-area";
import { configureScrollAreaForChat } from "../internal/scroll-area";

export interface ConversationLabels {
  /** The reading area's accessible name. Defaults to "Conversation reading area". */
  viewport?: string;
  /** The return-to-latest button's text. Defaults to "Back to latest message". */
  latest?: string;
}

export interface ConversationProps extends Props, ThemedProps<typeof conversationOptions> {
  /** Live built-in copy: the reading area's name and the return-to-latest button. */
  labels?: MaybeSignal<ConversationLabels>;
  /** Retired. Use `labels.viewport`. */
  ariaLabel?: never;
  /** Retired. Use `labels.latest`. */
  latestLabel?: never;
}

export interface ConversationLatestProps extends Props {
  /** Live built-in copy: the button's text when there are no children. */
  labels?: MaybeSignal<Pick<ConversationLabels, "latest">>;
}

/**
 * A normal-flow action for hosts that already own transcript scrolling.
 * Place it beside the host viewport in a height-constrained column; the host
 * owns visibility, returning to the end and restoring viewport focus.
 */
export function ConversationLatest(
  { children, labels, ref, ...props }: ConversationLatestProps,
  context: Context<typeof ConversationLatest>,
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
 * Do not combine with an application-owned scroll controller. Children can use MessageList.
 */
export function Conversation(
  { children, labels, latestPlacement, ref, ...props }: ConversationProps,
  context: Context<typeof Conversation>,
) {
  const hidden = signal(true);
  const reserve = derived(() => unwrap(latestPlacement) === "below");
  const controller = createScrollAreaController();
  configureScrollAreaForChat(
    controller,
    () => {
      hidden.value = controller.isAtEnd();
    },
    { deferInitialPlacement: true },
  );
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
      <ConversationLatest
        labels={labels}
        hidden={derived(() => hidden.value && !reserve.value)}
        inert={derived(() => hidden.value && reserve.value)}
        onClick={() => {
          controller.scrollToEnd();
          viewport?.focus({ preventScroll: true });
        }}
      />
    </ScrollArea>
  );
}

const conversationMeta = {
  name: "conversation",
  parts: ["root", "viewport", "content"],
  style: defineStyleProps(conversationOptions, { defaults: { latestPlacement: "overlay" } }),
} as const;
Conversation.meta = conversationMeta;
ConversationLatest.meta = { name: "conversation-latest", parts: ["root"] } as const;
