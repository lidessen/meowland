import { activeElementInRoot } from "../shared/dom-root";
import { registerElementShortcut, registerShortcut } from "./shortcuts";

import type { createPopupPosition } from "./popup-position";

export interface PopupVirtualAnchor {
  getBoundingClientRect(): DOMRect;
  contextElement?: Element;
}
type PopupAnchorValue = Element | DOMRect | PopupVirtualAnchor | { x: number; y: number };
export type PopupAnchor = PopupAnchorValue | (() => PopupAnchorValue | null | undefined);

export function readPopupAnchor(anchor: PopupAnchor | undefined) {
  return typeof anchor === "function" ? anchor() : anchor;
}

/** A popup surface and its anchor, shared by migrated and unmigrated families. */
export interface PopupEngineOptions {
  target?: "popover" | "dialog";
  getOpen(): boolean;
  requestClose(reason: "escape-key" | "outside-press" | "focus-out", event: Event): boolean | void;
  onKeyDown?(event: KeyboardEvent): void;
  anchor(): HTMLElement | null;
  /** Extra nodes that count as inside for dismissal, such as a separate trigger part. */
  isInside?(path: EventTarget[]): boolean;
  positionAnchor?: PopupAnchor;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  presentation?(): "popup" | "sheet";
  modal?(): boolean | "trap-focus";
  initialFocus?(): HTMLElement | null;
  finalFocus?(): HTMLElement | null;
  exitDuration?(panel: HTMLElement): number;
  onExitComplete?(): void;
  onNativeClose?(event: Event, returnValue: string): void;
  onNativeSubmit?(event: SubmitEvent, returnValue: string): void;
}

const focusableSelector =
  "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])";
const layers = new WeakMap<Document, HTMLElement[]>();
/** Limit keyboard actions to the current managed layer and any native modal above it. */
export function shortcutLayerPriority(element: HTMLElement): number {
  const document = element.ownerDocument;
  const within = (target: Element) => {
    let current: Element | null = element;
    while (current) {
      if (current === target) return true;
      const root = current.getRootNode();
      current = current.parentElement ?? ("host" in root ? (root as ShadowRoot).host : null);
    }
    return false;
  };
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  let current = active;
  while (current) {
    if (current.localName === "dialog" && current.matches(":modal")) {
      if (!within(current)) return -1;
      break;
    }
    const root = current.getRootNode();
    current = current.parentElement ?? ("host" in root ? (root as ShadowRoot).host : null);
  }
  const top = layers.get(document)?.at(-1);
  return top ? (within(top) ? 1 : -1) : 0;
}

export function registerPopupShortcut(
  element: HTMLElement,
  shortcut: string | undefined,
  enabled?: () => boolean,
) {
  return registerElementShortcut(element, shortcut, () =>
    !enabled || enabled() ? shortcutLayerPriority(element) : -1,
  );
}
const dismissers = new WeakMap<HTMLElement, () => void>();
const dismissedEvents = new WeakSet<Event>();
const scrollLocks = new WeakMap<Document, { count: number; overflow: string }>();
function lockScroll(document: Document): () => void {
  let lock = scrollLocks.get(document);
  if (!lock) {
    lock = { count: 0, overflow: document.body.style.overflow };
    scrollLocks.set(document, lock);
  }
  lock.count++;
  document.body.style.overflow = "hidden";
  return () => {
    if (--lock!.count === 0) {
      document.body.style.overflow = lock!.overflow;
      scrollLocks.delete(document);
    }
  };
}

export function createPopupEngine(
  options: PopupEngineOptions,
  createPosition?: typeof createPopupPosition,
) {
  let panel: HTMLElement | undefined;
  let alive = false;
  let placement: ReturnType<typeof createPopupPosition> | undefined;
  let restore = true;
  let restoreModal: (() => void) | undefined;
  let cancelExit: (() => void) | undefined;
  let suppressedNativeClose = 0;
  let nativeModal = false;
  let releaseNativeScroll: (() => void) | undefined;
  let activateGlobal: (() => void) | undefined;
  let deactivateGlobal: (() => void) | undefined;
  const isDialog = options.target === "dialog";
  const isShown = (surface: HTMLElement) =>
    isDialog ? (surface as HTMLDialogElement).open : surface.matches(":popover-open");
  const closeDialog = (surface: HTMLElement) => {
    const dialog = surface as HTMLDialogElement;
    if (!dialog.open) return;
    suppressedNativeClose++;
    dialog.close();
  };

  const focusInside = (surface: HTMLElement) => {
    (
      options.initialFocus?.() ??
      surface.querySelector<HTMLElement>(focusableSelector) ??
      surface
    ).focus();
  };

  const updateModal = (surface: HTMLElement, modal: boolean) => {
    if (!modal) {
      restoreModal?.();
      restoreModal = undefined;
      return;
    }
    if (restoreModal) return;
    const previous: Array<[HTMLElement, boolean]> = [];
    const view = surface.ownerDocument.defaultView!;
    let current: Element = surface;
    while (current.parentNode) {
      const parent = current.parentNode;
      if (!(parent instanceof view.Element) && !(parent instanceof view.ShadowRoot)) break;
      for (const sibling of parent.children) {
        if (sibling === current || !(sibling instanceof view.HTMLElement)) continue;
        previous.push([sibling, sibling.inert]);
        sibling.inert = true;
      }
      current = parent instanceof view.ShadowRoot ? parent.host : parent;
    }
    const releaseScroll = lockScroll(surface.ownerDocument);
    restoreModal = () => {
      for (const [sibling, inert] of previous) sibling.inert = inert;
      releaseScroll();
    };
  };

  const exit = (surface: HTMLElement) => {
    const complete = () => {
      if (isDialog) closeDialog(surface);
      else if (surface.matches(":popover-open")) surface.hidePopover();
      options.onExitComplete?.();
    };
    if (!options.exitDuration) {
      complete();
      return;
    }
    const view = surface.ownerDocument.defaultView!;
    const inert = surface.inert;
    let timer: number | undefined;
    const cancel = () => {
      if (timer !== undefined) view.clearTimeout(timer);
      surface.inert = inert;
      cancelExit = undefined;
    };
    const finish = () => {
      if (cancelExit !== cancel) return;
      cancel();
      complete();
    };
    surface.inert = true;
    cancelExit = cancel;
    // Read computed timing once the closed attributes driven by the change have been flushed.
    queueMicrotask(() => {
      if (cancelExit !== cancel) return;
      const duration = options.exitDuration?.(surface) ?? 0;
      if (Number.isFinite(duration) && duration > 0) timer = view.setTimeout(finish, duration);
      else finish();
    });
  };

  const sync = () => {
    const surface = panel;
    if (!surface?.isConnected) return;
    const anchor = options.anchor();
    const next = options.getOpen();
    const shown = isShown(surface);
    const stack = layers.get(surface.ownerDocument) ?? [];
    layers.set(surface.ownerDocument, stack);
    const index = stack.indexOf(surface);
    if (next && anchor) {
      const entering = !shown || index < 0;
      if (entering) {
        if (!isDialog && typeof surface.showPopover !== "function")
          throw new Error("Popover requires the browser Popover API");
        cancelExit?.();
        for (const existing of stack.slice()) {
          if (existing !== surface && !existing.contains(anchor)) dismissers.get(existing)?.();
        }
        if (!shown) {
          if (isDialog) {
            const dialog = surface as HTMLDialogElement;
            nativeModal = options.modal?.() === true;
            if (nativeModal) {
              dialog.showModal();
              releaseNativeScroll = lockScroll(dialog.ownerDocument);
            } else dialog.show();
          } else surface.showPopover();
        }
        if (index < 0) stack.push(surface);
        activateGlobal?.();
        placement?.reanchor();
      } else {
        if (isDialog && nativeModal !== (options.modal?.() === true)) {
          const focused = activeElementInRoot(surface);
          const keepFocus = focused && surface.contains(focused) ? (focused as HTMLElement) : null;
          closeDialog(surface);
          releaseNativeScroll?.();
          releaseNativeScroll = undefined;
          nativeModal = options.modal?.() === true;
          if (nativeModal) {
            (surface as HTMLDialogElement).showModal();
            releaseNativeScroll = lockScroll(surface.ownerDocument);
          } else (surface as HTMLDialogElement).show();
          if (keepFocus?.isConnected) keepFocus.focus({ preventScroll: true });
        } else placement?.position();
      }
      const modal = options.modal?.() ?? false;
      if (!isDialog) updateModal(surface, modal === true);
      const needsFocus = modal && !surface.contains(activeElementInRoot(surface));
      if ((entering && options.initialFocus) || needsFocus)
        queueMicrotask(() => {
          if (panel === surface && options.getOpen() && isShown(surface)) focusInside(surface);
        });
      restore = true;
    } else if (!next && index >= 0) {
      const hadFocus = surface.contains(activeElementInRoot(surface));
      placement?.stop();
      deactivateGlobal?.();
      stack.splice(index, 1);
      if (!isDialog) updateModal(surface, false);
      const returnFocus = restore;
      restore = true;
      if (isDialog) {
        closeDialog(surface);
        releaseNativeScroll?.();
        releaseNativeScroll = undefined;
        options.onExitComplete?.();
      } else exit(surface);
      if (returnFocus && hadFocus) (options.finalFocus?.() ?? anchor)?.focus();
    }
  };

  const attach = (element: HTMLElement) => {
    panel = element;
    alive = true;
    dismissers.set(element, () => {
      restore = false;
      options.requestClose(
        "outside-press",
        new element.ownerDocument.defaultView!.Event("dismiss"),
      );
    });
    const doc = element.ownerDocument;
    const win = doc.defaultView!;
    const topmost = () => {
      if (layers.get(doc)?.at(-1) !== element) return false;
      // Native modal dialogs outside this managed stack can still be above this surface.
      let active: Element | null = doc.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      let modal: Element | null = active;
      while (modal) {
        if (modal instanceof win.HTMLDialogElement && modal.matches(":modal")) break;
        const root = modal.getRootNode();
        modal = modal.parentElement ?? (root instanceof win.ShadowRoot ? root.host : null);
      }
      if (!modal) return true;
      let ancestor: Element | null = element;
      while (ancestor) {
        if (ancestor === modal) return true;
        const root = ancestor.getRootNode();
        ancestor = ancestor.parentElement ?? (root instanceof win.ShadowRoot ? root.host : null);
      }
      return false;
    };
    const outside = (event: PointerEvent) => {
      if (dismissedEvents.has(event) || !topmost()) return;
      let backdrop = false;
      if (isDialog) {
        if (event.target === element && options.modal?.() === true) {
          const bounds = element.getBoundingClientRect();
          backdrop =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
        }
        if (!backdrop) return;
      } else {
        const anchor = options.anchor();
        const path = event.composedPath();
        if (path.includes(element) || (anchor && path.includes(anchor)) || options.isInside?.(path))
          return;
      }
      dismissedEvents.add(event);
      // A native modal backdrop cannot transfer focus to the inert page beneath it.
      restore = backdrop;
      if (backdrop) event.preventDefault();
      if (options.requestClose("outside-press", event) === false) restore = true;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !topmost() || dismissedEvents.has(event)) return;
      dismissedEvents.add(event);
      const complete = (current: KeyboardEvent) => {
        if (current !== event) return;
        releaseComplete();
        win.clearTimeout(cleanup);
        if (event.defaultPrevented) return;
        if (!alive || !element.isConnected || !isShown(element) || !topmost()) {
          event.preventDefault();
          return;
        }
        options.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (!alive || !element.isConnected || !isShown(element) || !topmost()) return;
        event.stopImmediatePropagation();
        const before = activeElementInRoot(element);
        options.requestClose("escape-key", event);
        const after = activeElementInRoot(element);
        const anchor = options.anchor();
        if (
          !options.getOpen() &&
          anchor?.isConnected &&
          after !== anchor &&
          (!after || after === before || after === doc.body || element.contains(after))
        )
          anchor.focus();
      };
      const releaseComplete = registerShortcut(doc, complete, { priority: () => 1 });
      const cleanup = win.setTimeout(releaseComplete, 0);
    };
    const focus = (event: FocusEvent) => {
      if (!topmost()) return;
      const anchor = options.anchor();
      const path = event.composedPath();
      if (!path.includes(element) && options.modal?.()) {
        focusInside(element);
      } else if (
        !isDialog &&
        !path.includes(element) &&
        (!anchor || !path.includes(anchor)) &&
        !options.isInside?.(path)
      ) {
        restore = false;
        if (options.requestClose("focus-out", event) === false) restore = true;
      }
    };
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !topmost() || !options.modal?.()) return;
      const items = [...element.querySelectorAll<HTMLElement>(focusableSelector)].filter(
        (item) => item.getClientRects().length > 0,
      );
      if (!items.length) {
        event.preventDefault();
        element.focus();
        return;
      }
      const active = activeElementInRoot(element);
      if (event.shiftKey && active === items[0]) {
        event.preventDefault();
        items.at(-1)!.focus();
      } else if (!event.shiftKey && active === items.at(-1)) {
        event.preventDefault();
        items[0]!.focus();
      }
    };
    let releaseGlobalListeners: (() => void) | undefined;
    activateGlobal = () => {
      if (releaseGlobalListeners) return;
      doc.addEventListener("pointerdown", outside, true);
      const releaseEscape = registerShortcut(doc, escape, {
        capture: true,
        priority: () => (topmost() ? 1 : -1),
      });
      doc.addEventListener("focusin", focus);
      const releaseTrap = registerShortcut(doc, trap, {
        capture: true,
        priority: () => (topmost() ? 1 : -1),
      });
      releaseGlobalListeners = () => {
        doc.removeEventListener("pointerdown", outside, true);
        releaseEscape();
        doc.removeEventListener("focusin", focus);
        releaseTrap();
      };
    };
    deactivateGlobal = () => {
      releaseGlobalListeners?.();
      releaseGlobalListeners = undefined;
    };
    const cancel = (event: Event) => {
      if (!isDialog || !topmost()) return;
      event.preventDefault();
      options.requestClose("escape-key", event);
    };
    const close = (event: Event) => {
      if (!isDialog) return;
      if (suppressedNativeClose) {
        suppressedNativeClose--;
        return;
      }
      releaseNativeScroll?.();
      releaseNativeScroll = undefined;
      if (options.getOpen()) {
        options.onNativeClose?.(event, (element as HTMLDialogElement).returnValue);
        queueMicrotask(sync);
      }
    };
    const submit = (event: Event) => {
      if (!isDialog || event.defaultPrevented) return;
      const form = event.target;
      if (!(form instanceof win.HTMLFormElement) || form.method.toLowerCase() !== "dialog") return;
      const submitEvent = event as SubmitEvent;
      const submitter = submitEvent.submitter as HTMLButtonElement | HTMLInputElement | null;
      event.preventDefault();
      options.onNativeSubmit?.(submitEvent, submitter?.value ?? "");
    };
    element.addEventListener("cancel", cancel);
    element.addEventListener("close", close);
    element.addEventListener("submit", submit);
    if (!isDialog) placement = createPosition?.(element, options, topmost);
    queueMicrotask(() => {
      if (alive && element.isConnected) sync();
    });
    return () => {
      alive = false;
      placement?.dispose();
      placement = undefined;
      cancelExit?.();
      updateModal(element, false);
      deactivateGlobal?.();
      activateGlobal = undefined;
      deactivateGlobal = undefined;
      element.removeEventListener("cancel", cancel);
      element.removeEventListener("close", close);
      element.removeEventListener("submit", submit);
      const stack = layers.get(doc);
      const index = stack?.indexOf(element) ?? -1;
      if (index >= 0) stack!.splice(index, 1);
      releaseNativeScroll?.();
      releaseNativeScroll = undefined;
      if (isDialog) closeDialog(element);
      else if (element.matches(":popover-open")) element.hidePopover();
      panel = undefined;
    };
  };
  return {
    attach,
    sync,
    reanchor: () => placement?.reanchor(),
    configure: (settings: Partial<PopupEngineOptions>) => {
      Object.assign(options, settings);
      placement?.position();
    },
    skipFocusReturn: () => {
      restore = false;
    },
  };
}
