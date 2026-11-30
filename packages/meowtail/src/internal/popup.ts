import { autoUpdate, computePosition, offset, flip, shift, size } from "@floating-ui/dom";
import { activeElementInRoot } from "../shared/dom-root";
import { registerElementShortcut, registerShortcut } from "./shortcuts";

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

export function createPopup(options: PopupEngineOptions) {
  let panel: HTMLElement | undefined;
  let alive = false;
  let stopPosition = () => {};
  let position = () => {};
  let restore = true;
  let positionVersion = 0;
  let restoreModal: (() => void) | undefined;
  let cancelExit: (() => void) | undefined;
  let suppressedNativeClose = 0;
  let nativeModal = false;
  let releaseNativeScroll: (() => void) | undefined;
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
      surface.querySelector<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])",
      ) ??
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

  const referenceFor = (anchor: HTMLElement) => {
    const reference = readPopupAnchor(options.positionAnchor);
    if (!reference) return anchor;
    if ("nodeType" in reference) return reference;
    if ("getBoundingClientRect" in reference) {
      return {
        getBoundingClientRect: () => reference.getBoundingClientRect(),
        contextElement: reference.contextElement ?? anchor,
      };
    }
    return {
      getBoundingClientRect: () => anchor.ownerDocument.defaultView!.DOMRect.fromRect(reference),
      contextElement: anchor,
    };
  };

  const reanchor = () => {
    const surface = panel;
    const anchor = options.anchor();
    if (!surface?.isConnected || !anchor || !options.getOpen() || !surface.matches(":popover-open"))
      return;
    stopPosition();
    const reference = referenceFor(anchor);
    const stopAuto = autoUpdate(reference, surface, position, { elementResize: false });
    const view = surface.ownerDocument.defaultView;
    let frame = 0;
    const resized = view?.ResizeObserver
      ? new view.ResizeObserver(() => {
          if (frame) return;
          frame = view.requestAnimationFrame(() => {
            frame = 0;
            position();
          });
        })
      : undefined;
    resized?.observe(surface);
    resized?.observe("nodeType" in reference ? reference : reference.contextElement);
    stopPosition = () => {
      stopAuto();
      resized?.disconnect();
      if (frame) view?.cancelAnimationFrame(frame);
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
        if (!isDialog) reanchor();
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
        } else if (!isDialog) position();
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
      positionVersion++;
      const hadFocus = surface.contains(activeElementInRoot(surface));
      stopPosition();
      stopPosition = () => {};
      restoreWidth();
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

  let restoreWidth = () => {};
  const attach = (element: HTMLElement) => {
    panel = element;
    let savedWidth: { value: string; priority: string } | undefined;
    let engineWidth: string | undefined;
    const setWidth = (width: string) => {
      const current = element.style.getPropertyValue("width");
      if (!savedWidth || current !== engineWidth)
        savedWidth = { value: current, priority: element.style.getPropertyPriority("width") };
      element.style.setProperty("width", width);
      engineWidth = element.style.getPropertyValue("width");
    };
    restoreWidth = () => {
      if (savedWidth && element.style.getPropertyValue("width") === engineWidth) {
        if (savedWidth.value)
          element.style.setProperty("width", savedWidth.value, savedWidth.priority);
        else element.style.removeProperty("width");
      }
      savedWidth = undefined;
      engineWidth = undefined;
    };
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
    position = () => {
      const version = ++positionVersion;
      const anchor = options.anchor();
      if (isDialog || !anchor || !options.getOpen() || !element.matches(":popover-open")) return;
      element.style.maxHeight = "";
      Object.assign(element.style, {
        position: "fixed",
        margin: "0",
        inset: "auto",
        boxSizing: "border-box",
        overflowY: "auto",
      });
      if (options.presentation?.() === "sheet") {
        Object.assign(element.style, {
          left: "0",
          right: "0",
          top: "auto",
          bottom: "0",
          maxWidth: "100%",
          maxHeight: "90dvh",
        });
        setWidth("100%");
        element.dataset.side = "bottom";
        element.dataset.align = "center";
        element.style.setProperty("--transform-origin", "50% 100%");
        return;
      }
      element.style.right = "auto";
      element.style.bottom = "auto";
      restoreWidth();
      const reference = referenceFor(anchor);
      const align = options.align ?? "start";
      const side = options.side ?? "bottom";
      void computePosition(reference, element, {
        strategy: "fixed",
        placement: align === "center" ? side : `${side}-${align}`,
        middleware: [
          offset({ mainAxis: options.sideOffset ?? 6, alignmentAxis: options.alignOffset ?? 0 }),
          flip({ padding: options.collisionPadding ?? 8 }),
          shift({ padding: options.collisionPadding ?? 8 }),
          size({
            padding: options.collisionPadding ?? 8,
            apply({ availableWidth, availableHeight, rects }) {
              if (!alive || version !== positionVersion) return;
              const width = Math.max(0, Math.floor(availableWidth));
              element.style.maxWidth = `${width}px`;
              element.style.maxHeight = `${Math.max(0, Math.floor(availableHeight))}px`;
              element.style.setProperty("--anchor-width", `${rects.reference.width}px`);
              element.style.setProperty(
                "--anchor-fit-width",
                `${rects.reference.width || anchor.getBoundingClientRect().width}px`,
              );
              element.style.setProperty("--anchor-height", `${rects.reference.height}px`);
              element.style.setProperty("--available-width", `${width}px`);
              element.style.setProperty(
                "--available-height",
                `${Math.max(0, Math.floor(availableHeight))}px`,
              );
            },
          }),
        ],
      }).then(({ x, y, placement }) => {
        if (
          !alive ||
          version !== positionVersion ||
          !element.isConnected ||
          !element.matches(":popover-open")
        )
          return;
        element.style.left = `${x}px`;
        element.style.top = `${y}px`;
        const [actualSide, actualAlign = "center"] = placement.split("-");
        element.dataset.side = actualSide!;
        element.dataset.align = actualAlign;
        const cross = actualAlign === "start" ? "0%" : actualAlign === "end" ? "100%" : "50%";
        const origin =
          actualSide === "top"
            ? `${cross} 100%`
            : actualSide === "bottom"
              ? `${cross} 0%`
              : actualSide === "left"
                ? `100% ${cross}`
                : `0% ${cross}`;
        element.style.setProperty("--transform-origin", origin);
        const focused = activeElementInRoot(element);
        if (topmost() && focused && focused !== element && element.contains(focused)) {
          const bounds = element.getBoundingClientRect();
          const child = focused.getBoundingClientRect();
          const scale = bounds.height / element.offsetHeight || 1;
          if (child.top < bounds.top)
            element.scrollTop += Math.floor((child.top - bounds.top) / scale);
          else if (child.bottom > bounds.bottom)
            element.scrollTop += Math.ceil((child.bottom - bounds.bottom) / scale);
        }
      });
    };
    const outside = (event: PointerEvent) => {
      const anchor = options.anchor();
      const bounds = element.getBoundingClientRect();
      const backdrop =
        isDialog &&
        event.target === element &&
        options.modal?.() === true &&
        (event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom);
      if (
        !dismissedEvents.has(event) &&
        topmost() &&
        (backdrop ||
          (!isDialog &&
            !event.composedPath().includes(element) &&
            (!anchor || !event.composedPath().includes(anchor))))
      ) {
        dismissedEvents.add(event);
        // A native modal backdrop cannot transfer focus to the inert page beneath it.
        restore = backdrop;
        if (backdrop) event.preventDefault();
        if (options.requestClose("outside-press", event) === false) restore = true;
      }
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
      const anchor = options.anchor();
      const path = event.composedPath();
      if (topmost() && !path.includes(element) && options.modal?.()) {
        focusInside(element);
      } else if (
        !isDialog &&
        topmost() &&
        !path.includes(element) &&
        (!anchor || !path.includes(anchor))
      ) {
        restore = false;
        if (options.requestClose("focus-out", event) === false) restore = true;
      }
    };
    doc.addEventListener("pointerdown", outside, true);
    const releaseEscape = registerShortcut(doc, escape, {
      capture: true,
      priority: () => (topmost() ? 1 : -1),
    });
    doc.addEventListener("focusin", focus);
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !topmost() || !options.modal?.()) return;
      const items = [
        ...element.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])",
        ),
      ].filter((item) => item.getClientRects().length > 0);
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
    const releaseTrap = registerShortcut(doc, trap, {
      capture: true,
      priority: () => (topmost() ? 1 : -1),
    });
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
    const observer = new win.MutationObserver(position);
    observer.observe(element, { childList: true, subtree: true, characterData: true });
    win.visualViewport?.addEventListener("resize", position);
    win.visualViewport?.addEventListener("scroll", position);
    queueMicrotask(() => {
      if (alive && element.isConnected) sync();
    });
    return () => {
      restoreWidth();
      alive = false;
      positionVersion++;
      observer.disconnect();
      stopPosition();
      cancelExit?.();
      updateModal(element, false);
      doc.removeEventListener("pointerdown", outside, true);
      releaseEscape();
      doc.removeEventListener("focusin", focus);
      releaseTrap();
      element.removeEventListener("cancel", cancel);
      element.removeEventListener("close", close);
      element.removeEventListener("submit", submit);
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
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
    reanchor,
    configure: (settings: Partial<PopupEngineOptions>) => {
      Object.assign(options, settings);
      position();
    },
    skipFocusReturn: () => {
      restore = false;
    },
  };
}
