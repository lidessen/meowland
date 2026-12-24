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
import { bindAgentActions } from "../internal/agent-actions";
import {
  createHoverPopup,
  createHoverPopupController,
  type HoverPopupChangeReason,
  type HoverPopupController,
} from "../internal/hover-popup";
import type { PopupAnchor } from "../internal/popup";
import type { ChangeDetails } from "../shared/change-details";
import { activeElementInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";

export type TooltipOpenChangeReason = HoverPopupChangeReason;
export type TooltipController = HoverPopupController;
export function createTooltipController(): TooltipController {
  return createHoverPopupController();
}

export interface TooltipState {
  readonly open: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}
export interface TooltipProps extends Props {
  content?: never;
  trigger?: never;
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  disabled?: MaybeSignal<boolean>;
  onOpenChange?: (open: boolean, details: ChangeDetails<TooltipOpenChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: TooltipOpenChangeReason; event: Event }) => void;
  controller?: TooltipController;
  delay?: number;
  closeDelay?: number;
  render?: (props: Props, state: TooltipState) => Child;
}
export interface TooltipPartProps extends Props {
  render?: (props: Props, state: TooltipState) => Child;
}
export interface TooltipContentProps extends TooltipPartProps {
  role?: never;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  anchor?: PopupAnchor;
}

const tooltipScope = createContext<{
  parts: Context<typeof Tooltip>["parts"];
  popup: ReturnType<typeof createHoverPopup>;
  contentId: ReturnType<typeof signal<ReadableSignal<string> | undefined>>;
  triggerElement: HTMLElement | undefined;
  contentElement: HTMLElement | undefined;
  defaultId(): string;
} | null>(null);

function useTooltip() {
  const scope = useContext(tooltipScope);
  if (!scope) throw new Error("Tooltip parts require Tooltip");
  return scope;
}

/**
 * Provides supplemental help on keyboard focus and pointer hover.
 * @keyboard Tab, Shift+Tab | Moving focus onto the trigger requests the tooltip.
 * @keyboard Escape | Request close of the topmost tooltip when dismissal is enabled.
 */
export function Tooltip(
  {
    id,
    open,
    defaultOpen,
    disabled,
    onOpenChange,
    dismissible,
    onDismissAttempt,
    delay = 350,
    closeDelay = 120,
    controller,
    render,
    children,
    ref,
    ...props
  }: TooltipProps,
  context: Context<typeof Tooltip>,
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
    touch: "ignore",
  });
  context.onCleanup(popup.dispose);
  const contentId = signal<ReadableSignal<string> | undefined>(undefined);
  let generated: string | undefined;
  const scope = {
    parts: context.parts,
    popup,
    contentId,
    triggerElement: undefined as HTMLElement | undefined,
    contentElement: undefined as HTMLElement | undefined,
    defaultId: () =>
      (generated ??= typeof id === "string" ? `${id}-content` : elementId("tooltip")),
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
    children: <tooltipScope.Provider value={scope}>{children}</tooltipScope.Provider>,
  };
  return render ? render(bindings, popup.state) : <span {...bindings} />;
}
Tooltip.meta = {
  name: "tooltip",
  parts: ["root", "trigger", "content"],
  agent: ["setOpen"],
} as const;

export function TooltipTrigger({ render, ref, ...props }: TooltipPartProps) {
  const scope = useTooltip();
  const { parts, popup, contentId } = scope;
  const bindings: Props = {
    ...props,
    "aria-describedby": deferStaticAttribute(
      derived(() => {
        const authored = unwrap(props["aria-describedby"]);
        const ids =
          typeof authored === "string" ? authored.trim().split(/\s+/).filter(Boolean) : [];
        const own = contentId.value?.value;
        return [...new Set(own ? [...ids, own] : ids)].join(" ") || undefined;
      }),
    ),
    ref: [
      composePartRef(parts.trigger),
      popup.triggerRef,
      (element: HTMLElement) => {
        scope.triggerElement = element;
        return () => {
          if (scope.triggerElement === element) scope.triggerElement = undefined;
        };
      },
      ref,
    ],
  };
  return render ? render(bindings, popup.state) : <button type="button" {...bindings} />;
}

/** Supplies noninteractive text associated with the trigger. */
export function TooltipContent({
  id,
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  render,
  ref,
  ...props
}: TooltipContentProps) {
  const scope = useTooltip();
  const { parts, popup, contentId, defaultId } = scope;
  if (contentId.value) throw new Error("A Tooltip can have one content part");
  const current = derived(() => (unwrap(id) as string | undefined) ?? defaultId());
  contentId.value = current;
  popup.configure({
    side,
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
    positionAnchor: anchor,
    // Keep focus where it is when Escape dismisses a hovered tooltip whose trigger is unfocused.
    onKeyDown(event) {
      if (event.key !== "Escape") return;
      const active = scope.contentElement ? activeElementInRoot(scope.contentElement) : null;
      const triggerFocused = Boolean(
        active &&
        scope.triggerElement &&
        (active === scope.triggerElement || scope.triggerElement.contains(active)),
      );
      if (triggerFocused) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      popup.request(false, "escape-key", event);
    },
  });
  const bindings: Props = {
    ...props,
    id: current,
    role: "tooltip",
    popover: "manual",
    "data-open": derived(() => (popup.state.open.value ? "" : undefined)),
    "data-closed": derived(() => (popup.state.open.value ? undefined : "")),
    ref: [
      composePartRef(parts.content),
      popup.attach,
      (element: HTMLElement) => {
        scope.contentElement = element;
        return () => {
          if (scope.contentElement === element) scope.contentElement = undefined;
          if (contentId.value === current) contentId.value = undefined;
        };
      },
      ref,
    ],
  };
  return render ? render(bindings, popup.state) : <span {...bindings} />;
}
