import {
  autoUpdate,
  computePosition,
  offset,
  flip,
  shift,
  size,
  type Middleware,
} from "@floating-ui/dom";
import { activeElementInRoot, elementByIdInRoot } from "../shared/dom-root";
import { readPopupAnchor, type PopupEngineOptions } from "./popup-engine";

function findPopupScroller(target: HTMLElement, boundary: HTMLElement): HTMLElement {
  let container = target.parentElement;
  while (container && container !== boundary) {
    const style = container.ownerDocument.defaultView?.getComputedStyle(container);
    const scrollable = style?.overflowY === "auto" || style?.overflowY === "scroll";
    if (scrollable && container.scrollHeight > container.clientHeight) return container;
    container = container.parentElement;
  }
  return boundary;
}

function popupVisibleBounds(scroller: HTMLElement) {
  const bounds = scroller.getBoundingClientRect();
  const scale = bounds.height / scroller.offsetHeight || 1;
  const style = scroller.ownerDocument.defaultView?.getComputedStyle(scroller);
  const topInset =
    ((parseFloat(style?.borderTopWidth ?? "0") || 0) +
      (parseFloat(style?.paddingTop ?? "0") || 0)) *
    scale;
  const bottomInset =
    ((parseFloat(style?.borderBottomWidth ?? "0") || 0) +
      (parseFloat(style?.paddingBottom ?? "0") || 0)) *
    scale;
  return {
    top: bounds.top + topInset,
    bottom: bounds.bottom - bottomInset,
    scale,
  };
}

function isPopupItemVisible(target: HTMLElement, boundary: HTMLElement): boolean {
  if (!boundary.contains(target)) return false;
  const scroller = findPopupScroller(target, boundary);
  const edge = popupVisibleBounds(scroller);
  const item = target.getBoundingClientRect();
  if (item.width === 0 && item.height === 0) return false;
  return item.top >= edge.top - 1 && item.bottom <= edge.bottom + 1;
}

/** Scroll an item into view within the popup without scrolling outer ancestors or the page. */
export function revealPopupItem(target: HTMLElement, boundary: HTMLElement): void {
  if (!boundary.contains(target)) return;
  const scroller = findPopupScroller(target, boundary);
  if (scroller.scrollHeight <= scroller.clientHeight) return;
  const edge = popupVisibleBounds(scroller);
  const item = target.getBoundingClientRect();
  if (item.width === 0 && item.height === 0) return;
  if (item.top < edge.top)
    scroller.scrollTop = Math.max(
      0,
      scroller.scrollTop + Math.floor((item.top - edge.top) / edge.scale),
    );
  else if (item.bottom > edge.bottom)
    scroller.scrollTop += Math.ceil((item.bottom - edge.bottom) / edge.scale);
}

function activeTargetInPopup(element: HTMLElement): HTMLElement | null {
  const view = element.ownerDocument.defaultView;
  const focused = activeElementInRoot(element);
  if (!focused || focused === element) return null;
  if (element.contains(focused))
    return view && focused instanceof view.HTMLElement ? focused : null;
  const activeId = focused.getAttribute("aria-activedescendant");
  if (!activeId) return null;
  const active = elementByIdInRoot(element, activeId);
  return active && element.contains(active) ? active : null;
}

export function createPopupPosition(
  element: HTMLElement,
  options: PopupEngineOptions,
  topmost: () => boolean,
) {
  const win = element.ownerDocument.defaultView!;
  let alive = true;
  let positionVersion = 0;
  let keepActiveVisible = false;
  let stopPosition = () => {};
  let savedWidth: { value: string; priority: string } | undefined;
  let engineWidth: string | undefined;
  const setWidth = (width: string) => {
    const current = element.style.getPropertyValue("width");
    if (!savedWidth || current !== engineWidth)
      savedWidth = { value: current, priority: element.style.getPropertyPriority("width") };
    element.style.setProperty("width", width);
    engineWidth = element.style.getPropertyValue("width");
  };
  const restoreWidth = () => {
    if (savedWidth && element.style.getPropertyValue("width") === engineWidth) {
      if (savedWidth.value)
        element.style.setProperty("width", savedWidth.value, savedWidth.priority);
      else element.style.removeProperty("width");
    }
    savedWidth = undefined;
    engineWidth = undefined;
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
    const surface = element;
    const anchor = options.anchor();
    if (!surface.isConnected || !anchor || !options.getOpen() || !surface.matches(":popover-open"))
      return;
    stopPosition();
    keepActiveVisible = true;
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
    const mutations = view?.MutationObserver ? new view.MutationObserver(position) : undefined;
    mutations?.observe(surface, { childList: true, subtree: true, characterData: true });
    win.visualViewport?.addEventListener("resize", position);
    win.visualViewport?.addEventListener("scroll", position);
    stopPosition = () => {
      stopAuto();
      resized?.disconnect();
      mutations?.disconnect();
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
      if (frame) view?.cancelAnimationFrame(frame);
    };
  };

  const position = () => {
    const version = ++positionVersion;
    const anchor = options.anchor();
    if (!anchor || !options.getOpen() || !element.matches(":popover-open")) return;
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
    const padding = options.collisionPadding ?? 8;
    const horizontal = side === "left" || side === "right";
    const baseFlip = flip({ padding, fallbackAxisSideDirection: horizontal ? "end" : "none" });
    const flipMiddleware: Middleware = {
      name: "flip",
      async fn(state) {
        // Measure flip candidates against unclamped height without clearing maxHeight,
        // which would force an unclamped reflow and clamp scrollTop back to 0.
        const overflowY = element.style.maxHeight ? element.scrollHeight - element.clientHeight : 0;
        if (overflowY <= 1) return baseFlip.fn(state);
        const [placementSide, placementAlign = "center"] = state.placement.split("-");
        const yOffset =
          placementSide === "top"
            ? -overflowY
            : placementSide === "left" || placementSide === "right"
              ? placementAlign === "end"
                ? -overflowY
                : placementAlign === "center"
                  ? -overflowY / 2
                  : 0
              : 0;
        return baseFlip.fn({
          ...state,
          y: state.y + yOffset,
          rects: {
            reference: state.rects.reference,
            floating: {
              ...state.rects.floating,
              height: state.rects.floating.height + overflowY,
            },
          },
        });
      },
    };
    void computePosition(reference, element, {
      strategy: "fixed",
      placement: align === "center" ? side : `${side}-${align}`,
      middleware: [
        offset({ mainAxis: options.sideOffset ?? 6, alignmentAxis: options.alignOffset ?? 0 }),
        flipMiddleware,
        // Allow horizontal popups (submenus) to shift into view when neither side fits.
        shift({ padding, crossAxis: horizontal }),
        size({
          padding,
          apply({ availableWidth, availableHeight, rects }) {
            if (!alive || version !== positionVersion) return;
            const width = Math.max(0, Math.floor(availableWidth));
            const height = Math.max(0, Math.floor(availableHeight));
            const nextMaxWidth = `${width}px`;
            const nextMaxHeight = `${height}px`;
            if (element.style.maxWidth !== nextMaxWidth) element.style.maxWidth = nextMaxWidth;
            if (element.style.maxHeight !== nextMaxHeight) {
              if (height < element.offsetHeight - 1 && topmost()) {
                const active = activeTargetInPopup(element);
                if (active && isPopupItemVisible(active, element)) keepActiveVisible = true;
              }
              element.style.maxHeight = nextMaxHeight;
            }
            element.style.setProperty("--anchor-width", `${rects.reference.width}px`);
            element.style.setProperty(
              "--anchor-fit-width",
              `${rects.reference.width || anchor.getBoundingClientRect().width}px`,
            );
            element.style.setProperty("--anchor-height", `${rects.reference.height}px`);
            element.style.setProperty("--available-width", nextMaxWidth);
            element.style.setProperty("--available-height", nextMaxHeight);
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
      if (keepActiveVisible && topmost()) {
        keepActiveVisible = false;
        const active = activeTargetInPopup(element);
        if (active) revealPopupItem(active, element);
      }
    });
  };
  const stop = () => {
    positionVersion++;
    keepActiveVisible = false;
    stopPosition();
    stopPosition = () => {};
    restoreWidth();
  };
  return {
    position,
    reanchor,
    stop,
    dispose() {
      alive = false;
      stop();
    },
  };
}
