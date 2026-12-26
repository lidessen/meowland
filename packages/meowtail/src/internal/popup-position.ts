import { autoUpdate, computePosition, offset, flip, shift, size } from "@floating-ui/dom";
import { activeElementInRoot } from "../shared/dom-root";
import { readPopupAnchor, type PopupEngineOptions } from "./popup-engine";

export function createPopupPosition(
  element: HTMLElement,
  options: PopupEngineOptions,
  topmost: () => boolean,
) {
  const win = element.ownerDocument.defaultView!;
  let alive = true;
  let positionVersion = 0;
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

  const position = () => {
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
    const collisionPadding = options.collisionPadding ?? 8;
    const horizontal = side === "left" || side === "right";
    void computePosition(reference, element, {
      strategy: "fixed",
      placement: align === "center" ? side : `${side}-${align}`,
      middleware: [
        offset({ mainAxis: options.sideOffset ?? 6, alignmentAxis: options.alignOffset ?? 0 }),
        flip({ padding: collisionPadding }),
        // Allow horizontal popups (submenus) to shift into view when neither side fits.
        shift({ padding: collisionPadding, crossAxis: horizontal }),
        size({
          padding: collisionPadding,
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
  const observer = new win.MutationObserver(position);
  observer.observe(element, { childList: true, subtree: true, characterData: true });
  win.visualViewport?.addEventListener("resize", position);
  win.visualViewport?.addEventListener("scroll", position);

  const stop = () => {
    positionVersion++;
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
      observer.disconnect();
      win.visualViewport?.removeEventListener("resize", position);
      win.visualViewport?.removeEventListener("scroll", position);
    },
  };
}
