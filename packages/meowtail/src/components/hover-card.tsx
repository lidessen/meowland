import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { defineOptions } from "meowcss";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { copyTextToClipboard } from "../clipboard";
import { Icon } from "../icons/icon";
import { bindAgentActions } from "../internal/agent-actions";
import {
  createHoverPopup,
  createHoverPopupController,
  type HoverPopupChangeReason,
  type HoverPopupController,
} from "../internal/hover-popup";
import type { ChangeDetails } from "../shared/change-details";
import { elementId } from "../shared/element-id";

const hoverCardOptions = defineOptions("hover-card", { variant: ["compact", "preview"] });
export type HoverCardOpenChangeReason = HoverPopupChangeReason;
export type HoverCardController = HoverPopupController;
export function createHoverCardController(): HoverCardController {
  return createHoverPopupController();
}

export interface HoverCardState {
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}
export interface HoverCardProps extends Props, ThemedProps<typeof hoverCardOptions> {
  trigger?: never;
  content?: never;
  openDelay?: never;
  widthAnchor?: never;
  copyText?: never;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  disabled?: MaybeSignal<boolean>;
  onOpenChange?: (open: boolean, details: ChangeDetails<HoverCardOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: HoverCardOpenChangeReason; event: Event }) => void;
  controller?: HoverCardController;
  delay?: number;
  closeDelay?: number;
  render?: (props: Props, state: HoverCardState) => Child;
}
export interface HoverCardPartProps extends Props {
  render?: (props: Props, state: HoverCardState) => Child;
}
export interface HoverCardVirtualAnchor {
  getBoundingClientRect(): DOMRect;
  contextElement?: HTMLElement;
}
type Anchor = Element | DOMRect | HoverCardVirtualAnchor | { x: number; y: number };
export interface HoverCardContentProps extends HoverCardPartProps {
  role?: never;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: Anchor | (() => Anchor | null);
}
export interface HoverCardCopyLabels {
  copy: string;
  copied: string;
  failed: string;
}
const defaultCopyLabels: HoverCardCopyLabels = {
  copy: "Copy",
  copied: "Copied",
  failed: "Copy failed; select the text and try again.",
};
export interface HoverCardCopyProps extends HoverCardPartProps {
  text: MaybeSignal<string>;
  labels?: MaybeSignal<Partial<HoverCardCopyLabels>>;
  onCopy?: (text: string) => Promise<void>;
}

type Id = ReadableSignal<string>;
const cardScope = createContext<{
  parts: Context<typeof HoverCard>["parts"];
  popup: ReturnType<typeof createHoverPopup>;
  triggerId: ReturnType<typeof signal<Id | undefined>>;
  contentId: ReturnType<typeof signal<Id | undefined>>;
  defaultId(part: "trigger" | "content"): string;
} | null>(null);

function useHoverCard() {
  const scope = useContext(cardScope);
  if (!scope) throw new Error("HoverCard parts require HoverCard");
  return scope;
}

/** Opens a supplementary preview from a pointer, the keyboard, or a tap. */
export function HoverCard(
  {
    id,
    trigger: _trigger,
    content: _content,
    openDelay: _openDelay,
    widthAnchor: _widthAnchor,
    copyText: _copyText,
    open,
    defaultOpen,
    disabled,
    onOpenChange,
    dismissible,
    onDismissAttempt,
    delay = 500,
    closeDelay = 120,
    controller,
    render,
    children,
    ref,
    ...props
  }: HoverCardProps,
  context: Context<typeof HoverCard>,
) {
  const popup = createHoverPopup({
    open,
    defaultOpen,
    disabled,
    onOpenChange,
    dismissible,
    onDismissAttempt,
    delay,
    closeDelay,
    controller,
    touch: "toggle",
  });
  context.onCleanup(popup.dispose);
  let baseId: string | undefined;
  const scope = {
    parts: context.parts,
    popup,
    triggerId: signal<Id | undefined>(undefined),
    contentId: signal<Id | undefined>(undefined),
    defaultId(part: "trigger" | "content") {
      baseId ??= typeof id === "string" ? id : elementId("hover-card");
      return `${baseId}-${part}`;
    },
  };
  const bindings: Props = {
    ...props,
    ...popup.rootEvents(props),
    id,
    "data-open": derived(() => (popup.state.open.value ? "" : undefined)),
    ref: [
      composePartRef(context.parts.root),
      popup.rootRef,
      (root: HTMLElement) =>
        bindAgentActions(root, context.parts.root, {
          setOpen: (next) =>
            typeof next === "boolean" && popup.request(next, "imperative", undefined, "agent"),
        }),
      ref,
    ],
    children: <cardScope.Provider value={scope}>{children}</cardScope.Provider>,
  };
  return render ? render(bindings, popup.state) : <span {...bindings} />;
}

HoverCard.meta = {
  name: "hover-card",
  parts: ["root", "trigger", "content", "copy", "body", "hint", "feedback"],
  style: defineStyleProps(hoverCardOptions, { defaults: { variant: "compact" } }),
  agent: ["setOpen"],
} as const;

export function HoverCardTrigger({ render, id, ref, ...props }: HoverCardPartProps) {
  const { parts, popup, triggerId, contentId, defaultId } = useHoverCard();
  if (triggerId.value) throw new Error("A HoverCard can have one trigger");
  const current = derived(() => (unwrap(id) as string | undefined) ?? defaultId("trigger"));
  triggerId.value = current;
  const bindings: Props = {
    ...props,
    id: current,
    "aria-haspopup": "dialog",
    "aria-expanded": derived(() => String(popup.state.open.value)),
    "aria-controls": deferStaticAttribute(derived(() => contentId.value?.value)),
    "aria-disabled": derived(() => (popup.state.disabled.value ? "true" : undefined)),
    onClick(event: MouseEvent) {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) popup.activate(event);
    },
    ref: [
      composePartRef(parts.trigger),
      popup.triggerRef,
      () => () => {
        if (triggerId.value === current) triggerId.value = undefined;
      },
      ref,
    ],
  };
  return render ? render(bindings, popup.state) : <button type="button" {...bindings} />;
}

export function HoverCardContent({
  render,
  id,
  role: _role,
  anchor,
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  ref,
  ...props
}: HoverCardContentProps) {
  const { popup, parts, triggerId, contentId, defaultId } = useHoverCard();
  if (contentId.value) throw new Error("A HoverCard can have one content part");
  const current = derived(() => (unwrap(id) as string | undefined) ?? defaultId("content"));
  contentId.value = current;
  const readAnchor = () => (typeof anchor === "function" ? anchor() : anchor);
  popup.configure({
    side,
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
    anchorRect: anchor
      ? () => {
          const value = readAnchor();
          if (value && "getBoundingClientRect" in value) return value.getBoundingClientRect();
          const element = popup.anchor()!;
          if (!value) return element.getBoundingClientRect();
          return element.ownerDocument.defaultView!.DOMRect.fromRect(value);
        }
      : undefined,
    anchorElement: anchor
      ? () => {
          const value = readAnchor();
          if (value && "contextElement" in value && value.contextElement)
            return value.contextElement;
          if (value && "nodeType" in value) return value as HTMLElement;
          return popup.anchor();
        }
      : undefined,
  });
  const bindings: Props = {
    ...props,
    id: current,
    tabIndex: -1,
    role: "dialog",
    popover: "manual",
    "aria-labelledby": deferStaticAttribute(
      derived(
        () =>
          unwrap(props["aria-labelledby"]) ??
          (unwrap(props["aria-label"]) ? undefined : triggerId.value?.value),
      ),
    ),
    "data-open": derived(() => (popup.state.open.value ? "" : undefined)),
    "data-closed": derived(() => (popup.state.open.value ? undefined : "")),
    ref: [
      composePartRef(parts.content),
      popup.attach,
      () => () => {
        if (contentId.value === current) contentId.value = undefined;
      },
      ref,
    ],
  };
  return render ? render(bindings, popup.state) : <div {...bindings} />;
}

/** Adds copy to selectable content without intercepting an active text selection. */
export function HoverCardCopy({
  text,
  labels,
  onCopy,
  render,
  ref,
  children,
  ...props
}: HoverCardCopyProps) {
  const { popup, parts } = useHoverCard();
  const state = signal<"idle" | "copied" | "failed">("idle");
  const pending = signal(false);
  const feedback = signal("");
  const words = derived(() => ({ ...defaultCopyLabels, ...unwrap(labels) }));
  let session = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const reset = () => {
    session++;
    clearTimeout(timer);
    feedback.value = "";
    state.value = "idle";
    pending.value = false;
  };
  const copy = async (event: Event) => {
    if (pending.value || popup.state.disabled.value || !popup.state.open.value) return;
    const target = event.currentTarget as HTMLElement;
    const selection = target.ownerDocument.getSelection();
    if (selection && !selection.isCollapsed) {
      for (let i = 0; i < selection.rangeCount; i++)
        if (selection.getRangeAt(i).intersectsNode(target)) return;
    }
    reset();
    pending.value = true;
    const active = session;
    try {
      await (onCopy ?? copyTextToClipboard)(unwrap(text));
      if (active !== session || !popup.state.open.value) return;
      state.value = "copied";
      feedback.value = words.value.copied;
      timer = setTimeout(reset, 1500);
    } catch {
      if (active !== session || !popup.state.open.value) return;
      state.value = "failed";
      feedback.value = words.value.failed;
    } finally {
      if (active === session) pending.value = false;
    }
  };
  const bindings: Props = {
    ...props,
    role: "button",
    tabIndex: 0,
    "aria-label": props["aria-label"] ?? derived(() => `${words.value.copy}: ${unwrap(text)}`),
    "aria-busy": derived(() => (pending.value ? "true" : undefined)),
    "data-pending": pending,
    "data-copy-state": state,
    onClick(event: MouseEvent) {
      if (typeof props.onClick === "function") props.onClick(event);
      if (!event.defaultPrevented) void copy(event);
    },
    onKeyDown(event: KeyboardEvent) {
      if (typeof props.onKeyDown === "function") props.onKeyDown(event);
      if (
        event.defaultPrevented ||
        event.target !== event.currentTarget ||
        (event.key !== "Enter" && event.key !== " ")
      )
        return;
      event.preventDefault();
      void copy(event);
    },
    ref: [
      composePartRef(parts.copy),
      () => {
        const stop = popup.state.open.subscribe((open) => {
          if (!open) reset();
        });
        return () => {
          stop();
          reset();
        };
      },
      ref,
    ],
    children: [
      <div ref={parts.body}>{children}</div>,
      <span aria-hidden="true" ref={parts.hint}>
        <Icon name="copy" />
        <Icon name="check" />
        {derived(() => (state.value === "copied" ? words.value.copied : words.value.copy))}
      </span>,
      <span role="status" ref={parts.feedback}>
        {feedback}
      </span>,
    ],
  };
  return render ? render(bindings, popup.state) : <div {...bindings} />;
}
