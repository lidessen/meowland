import { autoUpdate, computePosition, offset, flip, shift, size } from "@floating-ui/dom";
import { activeElementInRoot } from "../shared/dom-root";
import { registerShortcut } from "./shortcuts";

/** A popup surface and its anchor, shared by migrated and unmigrated families. */
export interface PopupEngineOptions {
  getOpen(): boolean;
  requestClose(reason: "escape-key" | "outside-press" | "focus-out", event: Event): boolean | void;
  onKeyDown?(event: KeyboardEvent): void;
  anchor(): HTMLElement | null;
  anchorRect?(): DOMRect;
  anchorElement?(): HTMLElement | null;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  matchTriggerWidth?: boolean;
  presentation?(): "popup" | "sheet";
  modal?(): boolean | "trap-focus";
  initialFocus?(): HTMLElement | null;
  finalFocus?(): HTMLElement | null;
  exitDuration?(panel: HTMLElement): number;
  onExitComplete?(): void;
}

const layers = new WeakMap<Document, HTMLElement[]>();
const dismissers = new WeakMap<HTMLElement, () => void>();
const dismissedEvents = new WeakSet<Event>();

export function createPopup(options: PopupEngineOptions) {
  let panel: HTMLElement | undefined;
  let alive = false;
  let stopPosition = () => {};
  let position = () => {};
  let restore = true;
  let positionVersion = 0;
  let restoreModal: (() => void) | undefined;
  let cancelExit: (() => void) | undefined;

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
    const body = surface.ownerDocument.body;
    const overflow = body.style.overflow;
    body.style.overflow = "hidden";
    restoreModal = () => {
      for (const [sibling, inert] of previous) sibling.inert = inert;
      body.style.overflow = overflow;
    };
  };

  const referenceFor = (anchor: HTMLElement) =>
    options.anchorRect
      ? {
          getBoundingClientRect: options.anchorRect,
          contextElement: options.anchorElement?.() ?? anchor,
        }
      : anchor;

  const reanchor = () => {
    const surface = panel;
    const anchor = options.anchor();
    if (!surface?.isConnected || !anchor || !options.getOpen() || !surface.matches(":popover-open"))
      return;
    stopPosition();
    const stopAuto = autoUpdate(referenceFor(anchor), surface, position, { elementResize: false });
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
    resized?.observe(options.anchorElement?.() ?? anchor);
    stopPosition = () => {
      stopAuto();
      resized?.disconnect();
      if (frame) view?.cancelAnimationFrame(frame);
    };
  };

  const exit = (surface: HTMLElement) => {
    const complete = () => {
      if (surface.matches(":popover-open")) surface.hidePopover();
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
    const shown = surface.matches(":popover-open");
    const stack = layers.get(surface.ownerDocument) ?? [];
    layers.set(surface.ownerDocument, stack);
    const index = stack.indexOf(surface);
    if (next && anchor) {
      const entering = !shown || index < 0;
      if (entering) {
        if (typeof surface.showPopover !== "function")
          throw new Error("Popover requires the browser Popover API");
        cancelExit?.();
        for (const existing of stack.slice()) {
          if (existing !== surface && !existing.contains(anchor)) dismissers.get(existing)?.();
        }
        if (!shown) surface.showPopover();
        if (index < 0) stack.push(surface);
        reanchor();
      } else {
        position();
      }
      const modal = options.modal?.() ?? false;
      updateModal(surface, modal === true);
      const needsFocus = modal && !surface.contains(activeElementInRoot(surface));
      if ((entering && options.initialFocus) || needsFocus)
        queueMicrotask(() => {
          if (panel === surface && options.getOpen() && surface.matches(":popover-open"))
            focusInside(surface);
        });
      restore = true;
    } else if (!next && index >= 0) {
      positionVersion++;
      const hadFocus = surface.contains(activeElementInRoot(surface));
      stopPosition();
      stopPosition = () => {};
      stack.splice(index, 1);
      updateModal(surface, false);
      const returnFocus = restore;
      restore = true;
      exit(surface);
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
    const topmost = () => layers.get(doc)?.at(-1) === element;
    position = () => {
      const version = ++positionVersion;
      const anchor = options.anchor();
      if (!anchor || !options.getOpen() || !element.matches(":popover-open")) return;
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
          width: "100%",
          maxWidth: "100%",
          maxHeight: "90dvh",
        });
        element.dataset.side = "bottom";
        element.dataset.align = "center";
        element.style.setProperty("--transform-origin", "50% 100%");
        return;
      }
      element.style.right = "auto";
      element.style.bottom = "auto";
      if (!options.matchTriggerWidth) element.style.width = "";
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
              element.style.setProperty("--anchor-height", `${rects.reference.height}px`);
              element.style.setProperty("--available-width", `${width}px`);
              element.style.setProperty(
                "--available-height",
                `${Math.max(0, Math.floor(availableHeight))}px`,
              );
              if (options.matchTriggerWidth)
                element.style.width = `${Math.min(Math.floor(rects.reference.width), width)}px`;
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
      if (
        !dismissedEvents.has(event) &&
        topmost() &&
        !event.composedPath().includes(element) &&
        (!anchor || !event.composedPath().includes(anchor))
      ) {
        dismissedEvents.add(event);
        restore = false;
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
        if (!alive || !element.isConnected || !element.matches(":popover-open") || !topmost()) {
          event.preventDefault();
          return;
        }
        options.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (!alive || !element.isConnected || !element.matches(":popover-open") || !topmost())
          return;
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
      } else if (topmost() && !path.includes(element) && (!anchor || !path.includes(anchor))) {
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
    const observer = new win.MutationObserver(position);
    observer.observe(element, { childList: true, subtree: true, characterData: true });
    win.visualViewport?.addEventListener("resize", position);
    win.visualViewport?.addEventListener("scroll", position);
    queueMicrotask(() => {
      if (alive && element.isConnected) sync();
    });
    return () => {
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
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
      const stack = layers.get(doc);
      const index = stack?.indexOf(element) ?? -1;
      if (index >= 0) stack!.splice(index, 1);
      if (element.matches(":popover-open")) element.hidePopover();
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
