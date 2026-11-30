import type { Props } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  createChangeDetails,
  isDismissal,
  type ChangeDetails,
  type PopupChangeReason,
} from "../shared/change-details";
import { createPopup } from "./popup";

export type HoverPopupChangeReason = PopupChangeReason | "hover-enter" | "hover-leave" | "focus-in";

export interface HoverPopupController {
  isOpen(): boolean;
  setOpen(open: boolean): boolean;
}

const bindings = new WeakMap<HoverPopupController, HoverPopupController>();

export function createHoverPopupController(): HoverPopupController {
  const controller: HoverPopupController = {
    isOpen: () => bindings.get(controller)?.isOpen() ?? false,
    setOpen: (open) => bindings.get(controller)?.setOpen(open) ?? false,
  };
  return controller;
}

export interface HoverPopupOptions {
  open?: MaybeSignal<boolean>;
  defaultOpen?: boolean;
  disabled?: MaybeSignal<boolean>;
  onOpenChange?: (open: boolean, details: ChangeDetails<HoverPopupChangeReason>) => void;
  dismissible?: MaybeSignal<boolean>;
  onDismissAttempt?: (attempt: { reason: HoverPopupChangeReason; event: Event }) => void;
  delay: number;
  closeDelay: number;
  touch?: "ignore" | "toggle";
  controller?: HoverPopupController;
}

export function createHoverPopup(options: HoverPopupOptions) {
  const local = signal(options.defaultOpen ?? false);
  const preferred = options.open ?? local;
  const disabled = derived(() => Boolean(unwrap(options.disabled)));
  const open = derived(() => !disabled.value && unwrap(preferred));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hovered = false;
  let focused = false;
  let dismissed = false;
  let touch = false;
  let openAtTouch = false;
  let root: HTMLElement | null = null;
  let trigger: HTMLElement | null = null;

  const clear = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const request = (
    next: boolean,
    reason: HoverPopupChangeReason,
    event?: Event,
    source?: "agent",
  ) => {
    clear();
    if (
      next === open.value ||
      (next && disabled.value) ||
      (options.open !== undefined && !options.onOpenChange)
    )
      return false;
    if (!next && (isDismissal(reason) || reason === "hover-leave")) {
      if (event) options.onDismissAttempt?.({ reason, event });
      if (options.dismissible !== undefined && !unwrap(options.dismissible)) return false;
    }
    const details = createChangeDetails(reason, event, source);
    options.onOpenChange?.(next, details);
    if (details.canceled) return false;
    if (options.open === undefined) local.value = next;
    return true;
  };
  const popup = createPopup({
    getOpen: () => open.value,
    anchor: () => trigger ?? root,
    requestClose(reason, event) {
      const accepted = request(false, reason, event);
      if (accepted && reason !== "focus-out") dismissed = true;
      return accepted;
    },
  });
  const releaseOpen = open.subscribe(() => popup.sync());
  const releaseDisabled = disabled.subscribe((value) => {
    if (value) {
      clear();
      if (options.open === undefined) local.value = false;
    }
  });
  const controller = options.controller;
  if (controller) {
    if (bindings.has(controller))
      throw new Error("A hover popup controller can control one mounted popup");
    bindings.set(controller, {
      isOpen: () => open.value,
      setOpen: (next) => request(next, "imperative"),
    });
  }
  const schedule = (next: boolean, reason: HoverPopupChangeReason, event: Event, delay: number) => {
    clear();
    if (next && (disabled.value || dismissed)) return;
    if (delay > 0) timer = setTimeout(() => request(next, reason, event), delay);
    else request(next, reason, event);
  };
  const rootEvents = (props: Props): Props => ({
    onPointerEnter(event: PointerEvent) {
      if (typeof props.onPointerEnter === "function") props.onPointerEnter(event);
      if (event.defaultPrevented || event.pointerType === "touch") return;
      touch = false;
      hovered = true;
      schedule(true, "hover-enter", event, options.delay);
    },
    onPointerLeave(event: PointerEvent) {
      if (typeof props.onPointerLeave === "function") props.onPointerLeave(event);
      if (event.defaultPrevented || event.pointerType === "touch") return;
      hovered = false;
      dismissed = false;
      clear();
      if (!focused) schedule(false, "hover-leave", event, options.closeDelay);
    },
    onPointerDown(event: PointerEvent) {
      if (typeof props.onPointerDown === "function") props.onPointerDown(event);
      if (event.defaultPrevented) return;
      touch = event.pointerType === "touch";
      openAtTouch = open.value;
      if (touch && options.touch === "ignore") request(false, "outside-press", event);
    },
    onPointerCancel(event: PointerEvent) {
      if (typeof props.onPointerCancel === "function") props.onPointerCancel(event);
      if (event.pointerType === "touch") touch = false;
    },
    onClick(event: MouseEvent) {
      if (typeof props.onClick === "function") props.onClick(event);
      touch = false;
    },
    onFocusIn(event: FocusEvent) {
      if (typeof props.onFocusIn === "function") props.onFocusIn(event);
      if (event.defaultPrevented) return;
      focused = true;
      clear();
      if (!touch && !dismissed) request(true, "focus-in", event);
    },
    onFocusOut(event: FocusEvent) {
      if (typeof props.onFocusOut === "function") props.onFocusOut(event);
      if (event.defaultPrevented || root?.contains(event.relatedTarget as Node | null)) return;
      focused = false;
      touch = false;
      dismissed = false;
      if (!hovered) request(false, "focus-out", event);
    },
  });
  return {
    state: { open, disabled },
    anchor: () => trigger ?? root,
    request,
    rootEvents,
    configure: popup.configure,
    attach: popup.attach,
    rootRef(element: HTMLElement) {
      root = element;
      return () => {
        if (root === element) root = null;
      };
    },
    triggerRef(element: HTMLElement) {
      trigger = element;
      popup.reanchor();
      return () => {
        if (trigger === element) trigger = null;
      };
    },
    activate(event: MouseEvent) {
      if (options.touch !== "toggle") return;
      if (touch && openAtTouch) request(false, "trigger-press", event);
      else request(true, "trigger-press", event);
      touch = false;
    },
    dispose() {
      clear();
      releaseOpen();
      releaseDisabled();
      if (controller) bindings.delete(controller);
    },
  };
}
